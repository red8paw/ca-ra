import { z } from "zod";
import { ApiError, type Api } from "../api";
import type { Role } from "../domain";
import {
  jobRowSchema,
  profileRowSchema,
  songLyricsRowSchema,
  songRequestRowSchema,
  songRowSchema,
  type ProfileRow,
  type SongRow,
} from "../dto";
import { toJob, toProfile, toSong, toSongLyrics, toSongRequest } from "../mappers";
import { createSeed } from "./seed";

// shortcut: placeholder host, swap in the real CDN once the samples are uploaded.
const CDN_BASE_URL = "https://cdn.example.com";

export type FakeApiOptions = {
  /** Who is signed in when the fake starts. `signIn()` always signs in as the user. */
  signedInAs?: Role | null;
  /** Delay for every call, to see loading states in dev. */
  latencyMs?: number;
};

/** In-memory Api. Stores rows like the database and maps them like the real implementation. */
export const createFakeApi = ({ signedInAs = null, latencyMs = 0 }: FakeApiOptions = {}): Api => {
  // Parsing the seed through the DTO schemas keeps the fake data honest.
  const seed = createSeed();
  const db = {
    profiles: z.array(profileRowSchema).parse(seed.profiles),
    songs: z.array(songRowSchema).parse(seed.songs),
    songLyrics: z.array(songLyricsRowSchema).parse(seed.songLyrics),
    songRequests: z.array(songRequestRowSchema).parse(seed.songRequests),
    jobs: z.array(jobRowSchema).parse(seed.jobs),
  };
  const profileWithRole = (role: Role) => db.profiles.find((p) => p.role === role) ?? null;
  let current = signedInAs && profileWithRole(signedInAs);

  const run = async <T>(fn: () => T): Promise<T> => {
    if (latencyMs > 0) await new Promise((resolve) => setTimeout(resolve, latencyMs));
    return fn();
  };

  // The checks below mirror the RLS policies.
  const requireUser = (): ProfileRow => {
    if (!current) throw new ApiError("unauthenticated");
    return current;
  };

  const requireAdmin = (): ProfileRow => {
    const user = requireUser();
    if (user.role !== "admin") throw new ApiError("forbidden");
    return user;
  };

  const visibleSongs = (): SongRow[] => {
    const user = requireUser();
    return db.songs.filter((song) => user.role === "admin" || song.status === "ready");
  };

  const findVisibleSong = (id: string): SongRow => {
    const song = visibleSongs().find((s) => s.id === id);
    if (!song) throw new ApiError("not_found", `Song ${id} not found`);
    return song;
  };

  const findPendingRequest = (requestId: string) => {
    const request = db.songRequests.find((r) => r.id === requestId);
    if (!request) throw new ApiError("not_found", `Request ${requestId} not found`);
    if (request.status !== "pending") throw new ApiError("conflict", "Request is not pending");
    return request;
  };

  const now = () => new Date().toISOString();

  return {
    getCurrentProfile: () => run(() => (current ? toProfile(current) : null)),

    signIn: () =>
      run(() => {
        current = profileWithRole("user");
      }),

    signOut: () =>
      run(() => {
        current = null;
      }),

    listSongs: () => run(() => visibleSongs().map(toSong)),

    getSong: (id) => run(() => toSong(findVisibleSong(id))),

    getPlaybackSources: (songId) =>
      run(() => {
        const song = findVisibleSong(songId);
        if (song.status !== "ready") throw new ApiError("conflict", "Song is still processing");
        return {
          instrumentalUrl: `${CDN_BASE_URL}/${song.instrumental_path}`,
          originalUrl: `${CDN_BASE_URL}/${song.original_path}`,
          syncedLyricsUrl: `${CDN_BASE_URL}/${song.synced_lyrics_path}`,
        };
      }),

    listSongLyrics: () =>
      run(() => {
        const visibleIds = new Set(visibleSongs().map((song) => song.id));
        return db.songLyrics.filter((row) => visibleIds.has(row.song_id)).map(toSongLyrics);
      }),

    requestSong: (youtubeVideoId) =>
      run(() => {
        const user = requireUser();
        const known =
          db.songs.some((s) => s.youtube_video_id === youtubeVideoId) ||
          db.songRequests.some((r) => r.youtube_video_id === youtubeVideoId);
        if (known) throw new ApiError("conflict", "This song is already requested");

        const parsed = songRequestRowSchema.safeParse({
          id: crypto.randomUUID(),
          youtube_video_id: youtubeVideoId,
          requested_by: user.id,
          title: null,
          artist: null,
          status: "pending",
          song_id: null,
          created_at: now(),
        });
        if (!parsed.success) throw new ApiError("invalid_input", "Invalid YouTube video id");
        db.songRequests.push(parsed.data);
        return toSongRequest(parsed.data);
      }),

    listSongRequests: () =>
      run(() => {
        requireAdmin();
        return db.songRequests.map(toSongRequest);
      }),

    approveSongRequest: ({ requestId, title, artist, language }) =>
      run(() => {
        requireAdmin();
        const request = findPendingRequest(requestId);
        const song: SongRow = {
          id: crypto.randomUUID(),
          youtube_video_id: request.youtube_video_id,
          title,
          artist,
          language,
          status: "processing",
          duration_seconds: null,
          instrumental_path: null,
          original_path: null,
          synced_lyrics_path: null,
          created_at: now(),
          updated_at: now(),
        };
        db.songs.push(song);
        db.jobs.push({
          id: crypto.randomUUID(),
          song_id: song.id,
          status: "queued",
          error: null,
          attempts: 0,
          created_at: now(),
          updated_at: now(),
        });
        Object.assign(request, { status: "approved", song_id: song.id, title, artist });
        return toSong(song);
      }),

    rejectSongRequest: (requestId) =>
      run(() => {
        requireAdmin();
        findPendingRequest(requestId).status = "rejected";
      }),

    listJobs: () =>
      run(() => {
        requireAdmin();
        return db.jobs.map(toJob);
      }),
  };
};
