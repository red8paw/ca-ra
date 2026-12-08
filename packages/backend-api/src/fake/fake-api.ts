import { z } from "zod";
import { ApiError, type Api } from "../api";
import type { Role } from "../domain";
import {
  favoriteRowSchema,
  playbackFilesRowSchema,
  profileRowSchema,
  publishedSongRowSchema,
  queueEntryRowSchema,
  queueItemRowSchema,
  roomMemberRowSchema,
  roomRowSchema,
  songRowSchema,
  userMetadataSchema,
  type FavoriteRow,
  type ProfileRow,
  type SongRow,
} from "../dto";
import { toProfile, toQueueItem, toRoom, toSong } from "../mappers";
import { generateSongs } from "./generate-songs";
import { createSeed } from "./seed";

// D30: a public R2 bucket for the samples only; real songs are on the NAS (D81).
const CDN_BASE_URL = "https://pub-900307d60af847c4832d38077e6eb3b1.r2.dev";

/** The fake's covers are drawn, not hosted: a square in colours from the path, so each song has its own. */
export const fakeCoverUrl = (coverPath: string) => {
  let hue = 0;
  for (let i = 0; i < coverPath.length; i++) hue = (hue * 31 + coverPath.charCodeAt(i)) % 360;
  const color = (turn: number, lightness: number) => `hsl(${(hue + turn) % 360} 75% ${lightness}%)`;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">` +
    `<rect width="600" height="600" fill="${color(0, 55)}"/>` +
    `<circle cx="420" cy="190" r="150" fill="${color(150, 60)}"/>` +
    `<rect x="70" y="350" width="280" height="130" fill="${color(60, 45)}" transform="rotate(-12 210 415)"/>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

/**
 * The fake's tables. Fakes that share one are different users of one database, like the real
 * project (a room's host and guest, D62).
 */
export const createFakeDb = (generatedSongs = 0) => {
  // Parsing the seed through the DTO schemas keeps the fake data honest.
  const seed = createSeed();
  return {
    profiles: z.array(profileRowSchema).parse(seed.profiles),
    users: z.array(z.object({ id: z.uuid(), user_metadata: userMetadataSchema })).parse(seed.users),
    songs: z.array(songRowSchema).parse([...seed.songs, ...generateSongs(generatedSongs)]),
    favorites: z.array(favoriteRowSchema).parse([]),
    rooms: z.array(roomRowSchema).parse([]),
    roomMembers: z.array(roomMemberRowSchema).parse([]),
    queueItems: z.array(queueItemRowSchema).parse([]),
  };
};

export type FakeDb = ReturnType<typeof createFakeDb>;

export type FakeApiOptions = {
  /** Who is signed in when the fake starts. `signIn()` always signs in as the first user. */
  signedInAs?: Role | null;
  /** Delay for every call, to see loading states in dev. */
  latencyMs?: number;
  /** Made-up published songs added after the seed, to test search at scale (D44). */
  generatedSongs?: number;
  /** Another fake's database, to act as a second user. */
  db?: FakeDb;
};

/**
 * In-memory Api. Stores rows like the database tables and applies the same rules as the RLS
 * policies and SQL functions.
 */
export const createFakeApi = ({
  signedInAs = null,
  latencyMs = 0,
  generatedSongs = 0,
  db = createFakeDb(generatedSongs),
}: FakeApiOptions = {}): Api => {
  const profileWithRole = (role: Role) => db.profiles.find((p) => p.role === role) ?? null;
  let current = signedInAs && profileWithRole(signedInAs);

  const run = async <T>(fn: () => T): Promise<T> => {
    if (latencyMs > 0) await new Promise((resolve) => setTimeout(resolve, latencyMs));
    return fn();
  };

  const now = () => new Date().toISOString();

  // ---- RLS ----

  const requireUser = (): ProfileRow => {
    if (!current) throw new ApiError("unauthenticated");
    return current;
  };

  const isAdmin = () => requireUser().role === "admin";

  const findSong = (id: string): SongRow => {
    const song = db.songs.find((s) => s.id === id);
    if (!song) throw new ApiError("not_found", `Song ${id} not found`);
    return song;
  };

  /** Users only see published songs. */
  const findPublishedSong = (id: string): SongRow => {
    requireUser();
    const song = findSong(id);
    if (song.published_at === null) throw new ApiError("not_found", `Song ${id} not found`);
    return song;
  };

  // INTERVIEW: a safe generic: T comes from the schema, which PROVES it at runtime. <T>(value: unknown): T alone would be a hidden cast.
  const parseOrThrow = <T>(schema: z.ZodType<T>, value: unknown): T => {
    const parsed = schema.safeParse(value);
    if (!parsed.success) throw new ApiError("invalid_input", z.prettifyError(parsed.error));
    return parsed.data;
  };

  const isRoomMember = (roomId: string, user: ProfileRow) =>
    db.roomMembers.some((m) => m.room_id === roomId && m.user_id === user.id);

  // INTERVIEW: the fake goes through the same zod schema and mapper as the real Api, so mapping is never faked.
  const toPublishedSong = (song: SongRow) =>
    toSong(publishedSongRowSchema.parse(song), fakeCoverUrl);

  return {
    getCurrentProfile: () =>
      run(() => {
        if (!current) return null;
        const { id } = current;
        return toProfile(current, db.users.find((u) => u.id === id)?.user_metadata ?? {});
      }),

    signIn: () =>
      run(() => {
        current = profileWithRole("user");
      }),

    signOut: () =>
      run(() => {
        current = null;
      }),

    listSongs: () =>
      run(() => {
        requireUser();
        return db.songs.filter((s) => s.published_at !== null).map(toPublishedSong);
      }),

    getSong: (id) => run(() => toPublishedSong(findPublishedSong(id))),

    // The files rule (D81): files of published songs; an admin also previews the others.
    getPlaybackSources: (songId) =>
      run(() => {
        const song = isAdmin() ? findSong(songId) : findPublishedSong(songId);
        const files = playbackFilesRowSchema.parse(song);
        return {
          originalUrl: `${CDN_BASE_URL}/${files.original_audio_path}`,
          instrumentalUrl: `${CDN_BASE_URL}/${files.instrumental_path}`,
          syncedLyricsUrl: `${CDN_BASE_URL}/${files.synced_lyrics_path}`,
        };
      }),

    listFavoriteSongIds: () =>
      run(() => {
        const user = requireUser();
        return db.favorites.filter((f) => f.user_id === user.id).map((f) => f.song_id);
      }),

    setFavorite: ({ songId, favorite }) =>
      run(() => {
        const user = requireUser();
        const mine = (f: FavoriteRow) => f.user_id === user.id && f.song_id === songId;
        if (!favorite) {
          db.favorites = db.favorites.filter((f) => !mine(f));
          return;
        }
        // RLS: only a song the user can see (a missing one fails the same way).
        const song = db.songs.find((s) => s.id === songId);
        if (!song || (song.published_at === null && !isAdmin())) throw new ApiError("forbidden");
        if (db.favorites.some(mine)) return;
        db.favorites.push(
          parseOrThrow(favoriteRowSchema, { user_id: user.id, song_id: songId, created_at: now() }),
        );
      }),

    createRoom: () =>
      run(() => {
        const user = requireUser();
        const room = roomRowSchema.parse({
          id: crypto.randomUUID(),
          host_id: user.id,
          created_at: now(),
        });
        db.rooms.push(room);
        db.roomMembers.push({ room_id: room.id, user_id: user.id, joined_at: now() });
        return toRoom(room);
      }),

    joinRoom: (roomId) =>
      run(() => {
        const user = requireUser();
        // Postgres rejects a malformed uuid (22P02 → 400).
        parseOrThrow(z.uuid(), roomId);
        const room = db.rooms.find((r) => r.id === roomId);
        if (!room) throw new ApiError("not_found", "Room not found");
        if (!isRoomMember(roomId, user)) {
          db.roomMembers.push({ room_id: roomId, user_id: user.id, joined_at: now() });
        }
        return toRoom(room);
      }),

    // Insertion order is created_at order: items are only ever pushed.
    listQueue: (roomId) =>
      run(() => {
        const user = requireUser();
        if (!isRoomMember(roomId, user)) return [];
        return db.queueItems
          .filter((item) => item.room_id === roomId)
          .flatMap((item) => {
            const song = db.songs.find((s) => s.id === item.song_id);
            if (!song || song.published_at === null) return [];
            return [toQueueItem(queueEntryRowSchema.parse({ id: item.id, song }), fakeCoverUrl)];
          });
      }),

    addToQueue: ({ roomId, songId }) =>
      run(() => {
        const user = requireUser();
        const song = db.songs.find((s) => s.id === songId);
        if (!isRoomMember(roomId, user) || !song || song.published_at === null) {
          throw new ApiError("forbidden");
        }
        // unique (room_id, song_id), D74.
        if (db.queueItems.some((item) => item.room_id === roomId && item.song_id === songId)) {
          throw new ApiError("conflict", "The song is already in the queue");
        }
        db.queueItems.push(
          queueItemRowSchema.parse({
            id: crypto.randomUUID(),
            room_id: roomId,
            song_id: songId,
            added_by: user.id,
            created_at: now(),
          }),
        );
      }),

    // RLS: the delete sees only the host's rooms' items, so anyone else deletes nothing.
    removeFromQueue: (queueItemId) =>
      run(() => {
        const user = requireUser();
        const hosts = (roomId: string) =>
          db.rooms.some((r) => r.id === roomId && r.host_id === user.id);
        db.queueItems = db.queueItems.filter(
          (item) => item.id !== queueItemId || !hosts(item.room_id),
        );
      }),
  };
};
