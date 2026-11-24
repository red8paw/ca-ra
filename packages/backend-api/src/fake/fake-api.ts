import { z } from "zod";
import { ApiError, type Api, type SongInfo } from "../api";
import { isPipelineStep, type PipelineStep, type Role } from "../domain";
import {
  adminSongRowSchema,
  favoriteRowSchema,
  jobRowSchema,
  openRequestRowSchema,
  playbackFilesRowSchema,
  profileRowSchema,
  publishedSongRowSchema,
  queueEntryRowSchema,
  queueItemRowSchema,
  roomMemberRowSchema,
  roomRowSchema,
  songRequestRowSchema,
  songRowSchema,
  userMetadataSchema,
  type FavoriteRow,
  type ProfileRow,
  type SongRow,
} from "../dto";
import {
  toAdminSong,
  toJob,
  toOpenRequest,
  toProfile,
  toQueueItem,
  toRoom,
  toSong,
  toSongRequest,
} from "../mappers";
import { generateSongs } from "./generate-songs";
import { createSeed } from "./seed";
import { stageOf, toAdminSongRow, toOpenRequestRows } from "./views";

// D30: a public bucket for the samples only; real songs use a private bucket (D10).
const CDN_BASE_URL = "https://mplwdhfrjjnurtzhckdx.supabase.co/storage/v1/object/public";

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
    songRequests: z.array(songRequestRowSchema).parse(seed.songRequests),
    jobs: z.array(jobRowSchema).parse(seed.jobs),
    favorites: z.array(favoriteRowSchema).parse([]),
    rooms: z.array(roomRowSchema).parse([]),
    roomMembers: z.array(roomMemberRowSchema).parse([]),
    queueItems: z.array(queueItemRowSchema).parse([]),
    // Synced lyrics the admin saved (D51), by path: the CDN only has the samples.
    uploads: new Map<string, string>(),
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
 * In-memory Api. Stores rows like the database tables, computes the views like SQL, and
 * applies the same rules as the RLS policies and SQL functions. Jobs stay queued: there is
 * no fake worker.
 */
export const createFakeApi = ({
  signedInAs = null,
  latencyMs = 0,
  generatedSongs = 0,
  db = createFakeDb(generatedSongs),
}: FakeApiOptions = {}): Api => {
  const uploads = db.uploads;
  // shortcut: a data: URL, which the CSP's connect-src blocks in a build; fine in dev and tests,
  // where the fake runs. A fake build that edits timings would need a blob server.
  const fileUrl = (path: string) => {
    const upload = uploads.get(path);
    return upload === undefined
      ? `${CDN_BASE_URL}/${path}`
      : `data:application/json,${encodeURIComponent(upload)}`;
  };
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

  const requireAdmin = (): ProfileRow => {
    const user = requireUser();
    if (user.role !== "admin") throw new ApiError("forbidden");
    return user;
  };

  // The admin views and the jobs policy filter rows: a user gets an empty list, not an error (D45).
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

  // ---- SQL function rules ----

  // INTERVIEW: a safe generic: T comes from the schema, which PROVES it at runtime. <T>(value: unknown): T alone would be a hidden cast.
  const parseOrThrow = <T>(schema: z.ZodType<T>, value: unknown): T => {
    const parsed = schema.safeParse(value);
    if (!parsed.success) throw new ApiError("invalid_input", z.prettifyError(parsed.error));
    return parsed.data;
  };

  const requireNoActiveJob = (songId: string) => {
    const active = db.jobs.some(
      (j) => j.song_id === songId && (j.status === "queued" || j.status === "running"),
    );
    if (active) throw new ApiError("conflict", "A job is already queued or running");
  };

  const queueJob = (songId: string, step: PipelineStep) => {
    requireNoActiveJob(songId);
    db.jobs.push({
      id: crypto.randomUUID(),
      song_id: songId,
      step,
      status: "queued",
      error: null,
      created_at: now(),
      started_at: null,
      finished_at: null,
    });
  };

  const updateSong = (song: SongRow, changes: Partial<SongRow>) => {
    Object.assign(song, parseOrThrow(songRowSchema, { ...song, ...changes, updated_at: now() }));
  };

  const isRoomMember = (roomId: string, user: ProfileRow) =>
    db.roomMembers.some((m) => m.room_id === roomId && m.user_id === user.id);

  const adminSong = (song: SongRow) =>
    toAdminSong(adminSongRowSchema.parse(toAdminSongRow(song, db.jobs)));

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
        // INTERVIEW: the fake goes through the same zod schema and mapper as the real Api, so mapping is never faked.
        return db.songs
          .filter((s) => s.published_at !== null)
          .map((s) => toSong(publishedSongRowSchema.parse(s)));
      }),

    getSong: (id) => run(() => toSong(publishedSongRowSchema.parse(findPublishedSong(id)))),

    // Storage policy: files of published songs; the admin also previews songs in review.
    getPlaybackSources: (songId) =>
      run(() => {
        const song = isAdmin() ? findSong(songId) : findPublishedSong(songId);
        const files = playbackFilesRowSchema.safeParse(song);
        if (!files.success) throw new ApiError("conflict", "Song files are not ready");
        return {
          originalUrl: `${CDN_BASE_URL}/${files.data.original_audio_path}`,
          instrumentalUrl: `${CDN_BASE_URL}/${files.data.instrumental_path}`,
          syncedLyricsUrl: fileUrl(files.data.synced_lyrics_path),
        };
      }),

    requestSong: (youtubeVideoId) =>
      run(() => {
        const user = requireUser();
        // unique (requested_by, youtube_video_id)
        const duplicate = db.songRequests.some(
          (r) => r.requested_by === user.id && r.youtube_video_id === youtubeVideoId,
        );
        if (duplicate) throw new ApiError("conflict", "You already requested this song");
        const row = parseOrThrow(songRequestRowSchema, {
          id: crypto.randomUUID(),
          youtube_video_id: youtubeVideoId,
          requested_by: user.id,
          created_at: now(),
        });
        db.songRequests.push(row);
        return toSongRequest(row);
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
            return [toQueueItem(queueEntryRowSchema.parse({ id: item.id, song }))];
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

    listOpenRequests: () =>
      run(() => {
        if (!isAdmin()) return [];
        return toOpenRequestRows(db.songRequests, db.songs)
          .map((row) => toOpenRequest(openRequestRowSchema.parse(row)))
          .sort((a, b) => b.requestCount - a.requestCount);
      }),

    approveRequest: ({ youtubeVideoId, ...info }) =>
      run(() => {
        requireAdmin();
        if (!db.songRequests.some((r) => r.youtube_video_id === youtubeVideoId)) {
          throw new ApiError("not_found", "No request for this video");
        }
        if (db.songs.some((s) => s.youtube_video_id === youtubeVideoId)) {
          throw new ApiError("conflict", "This video already has a song");
        }
        const song = parseOrThrow(songRowSchema, {
          id: crypto.randomUUID(),
          youtube_video_id: youtubeVideoId,
          ...info,
          duration_seconds: null,
          original_audio_path: null,
          instrumental_path: null,
          vocals_path: null,
          lyrics: null,
          synced_lyrics_path: null,
          published_at: null,
          created_at: now(),
          updated_at: now(),
        } satisfies Record<keyof SongRow, unknown>);
        db.songs.push(song);
        queueJob(song.id, "audio");
        return adminSong(song);
      }),

    listAdminSongs: () => run(() => (isAdmin() ? db.songs.map(adminSong) : [])),

    listJobs: (songId) =>
      run(() => {
        if (!isAdmin()) return [];
        return db.jobs
          .filter((j) => j.song_id === songId)
          .map(toJob)
          .reverse();
      }),

    // Users read the columns of the songs they can see (RLS), so the lyrics of published songs.
    getSongLyrics: (songId) =>
      run(() => (isAdmin() ? findSong(songId) : findPublishedSong(songId)).lyrics),

    updateSongInfo: ({ songId, ...info }: { songId: string } & SongInfo) =>
      run(() => {
        requireAdmin();
        updateSong(findSong(songId), info);
      }),

    // Synced lyrics come from the lyrics text, so new text invalidates them.
    saveLyrics: ({ songId, lyrics }) =>
      run(() => {
        requireAdmin();
        const song = findSong(songId);
        if (song.published_at !== null) {
          throw new ApiError("conflict", "Unpublish the song before editing its lyrics");
        }
        const text = lyrics.trim();
        if (text === "") throw new ApiError("invalid_input", "Lyrics are empty");
        const changes = { lyrics: text, synced_lyrics_path: null };
        // SQL runs this in one transaction: check the job rule first, so a conflict saves nothing.
        if (stageOf({ ...song, ...changes }) === "alignment") requireNoActiveJob(song.id);
        updateSong(song, changes);
        if (stageOf(song) === "alignment") queueJob(song.id, "alignment");
      }),

    saveSyncedLyrics: ({ songId, syncedLyrics }) =>
      run(() => {
        requireAdmin();
        const song = findSong(songId);
        if (stageOf(song) !== "review") throw new ApiError("conflict", "Only songs in review");
        const path = `${songId}/karaoke-${Date.now()}.json`;
        uploads.set(path, JSON.stringify(syncedLyrics));
        updateSong(song, { synced_lyrics_path: path });
      }),

    retryStep: ({ songId, step }) =>
      run(() => {
        requireAdmin();
        const stage = stageOf(findSong(songId));
        if (!isPipelineStep(stage) || stage !== step) {
          throw new ApiError("conflict", `The song is at the ${stage} stage, not ${step}`);
        }
        queueJob(songId, step);
      }),

    stopJob: (songId) =>
      run(() => {
        requireAdmin();
        findSong(songId);
        const active = db.jobs.filter(
          (j) => j.song_id === songId && (j.status === "queued" || j.status === "running"),
        );
        if (active.length === 0) throw new ApiError("conflict", "No job is queued or running");
        for (const job of active) {
          job.status = "failed";
          job.error = "Stopped by an admin";
          job.finished_at = now();
        }
      }),

    publishSong: (songId) =>
      run(() => {
        requireAdmin();
        const song = findSong(songId);
        if (stageOf(song) !== "review") throw new ApiError("conflict", "Only songs in review");
        updateSong(song, { published_at: now() });
      }),

    unpublishSong: (songId) =>
      run(() => {
        requireAdmin();
        const song = findSong(songId);
        if (song.published_at === null) throw new ApiError("conflict", "Song is not published");
        updateSong(song, { published_at: null });
      }),
  };
};
