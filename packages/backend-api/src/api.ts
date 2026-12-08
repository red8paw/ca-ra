import type { Profile, QueueItem, Room, Song } from "./domain";

// INTERVIEW: the app never sees Supabase: one type, two implementations (fake for tests/dev/demo). Only this package may import @supabase/* (lint, D06b).
// The app depends on this type only. Two implementations: Supabase, and an in-memory fake.
// Reads map to tables; actions that change several rows map to SQL functions (one transaction each).

export type PlaybackSources = {
  originalUrl: string;
  instrumentalUrl: string;
  syncedLyricsUrl: string;
};

export type Api = {
  getCurrentProfile: () => Promise<Profile | null>;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;

  listSongs: () => Promise<Song[]>;
  getSong: (id: string) => Promise<Song>;
  /** The song's audio and word timings; an admin also gets a song that isn't published (a preview). */
  getPlaybackSources: (songId: string) => Promise<PlaybackSources>;
  /** The signed-in user's starred songs (D53). */
  listFavoriteSongIds: () => Promise<string[]>;
  /** Stars or unstars a song the user can see (else `forbidden`). Doing it twice changes nothing. */
  setFavorite: (input: { songId: string; favorite: boolean }) => Promise<void>;

  // Karaoke rooms (D62).
  /** A new room; the signed-in user is its host. */
  createRoom: () => Promise<Room>;
  /** Joins a room by its id (the link). Twice changes nothing; an unknown room is `not_found`. */
  joinRoom: (roomId: string) => Promise<Room>;
  /** The songs not sung yet, oldest first. Empty for a non-member. */
  listQueue: (roomId: string) => Promise<QueueItem[]>;
  /** A member adds a published song (else `forbidden`), once: a song already in the queue → `conflict`. */
  addToQueue: (input: { roomId: string; songId: string }) => Promise<void>;
  /** The host removes a song; for anyone else it removes nothing. */
  removeFromQueue: (queueItemId: string) => Promise<void>;
};

export const apiErrorCodes = [
  "unauthenticated",
  "forbidden",
  "not_found",
  "conflict",
  "invalid_input",
] as const;
export type ApiErrorCode = (typeof apiErrorCodes)[number];

export class ApiError extends Error {
  override readonly name = "ApiError";
  readonly code: ApiErrorCode;

  constructor(code: ApiErrorCode, message: string = code) {
    super(message);
    this.code = code;
  }
}
