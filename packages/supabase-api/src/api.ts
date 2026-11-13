import type { Job, Language, Profile, Song, SongLyrics, SongRequest } from "./domain";

// The app depends on this interface only. Two implementations: Supabase, and an in-memory fake.

export interface PlaybackSources {
  instrumentalUrl: string;
  originalUrl: string;
  lyricsUrl: string;
}

export interface ApproveSongRequestInput {
  requestId: string;
  title: string;
  artist: string;
  language: Language;
}

export interface Api {
  getCurrentProfile(): Promise<Profile | null>;
  signIn(): Promise<void>;
  signOut(): Promise<void>;

  listSongs(): Promise<Song[]>;
  getSong(id: string): Promise<Song>;
  getPlaybackSources(songId: string): Promise<PlaybackSources>;
  listSongLyrics(): Promise<SongLyrics[]>;
  requestSong(youtubeVideoId: string): Promise<SongRequest>;

  // Admin only.
  listSongRequests(): Promise<SongRequest[]>;
  approveSongRequest(input: ApproveSongRequestInput): Promise<Song>;
  rejectSongRequest(requestId: string): Promise<void>;
  listJobs(): Promise<Job[]>;
}

export type ApiErrorCode =
  "unauthenticated" | "forbidden" | "not_found" | "conflict" | "invalid_input";

export class ApiError extends Error {
  override readonly name = "ApiError";
  readonly code: ApiErrorCode;

  constructor(code: ApiErrorCode, message: string = code) {
    super(message);
    this.code = code;
  }
}
