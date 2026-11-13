// Domain models: what the app works with. camelCase, Dates, no storage paths.
// The domain owns the allowed values; the DTO schemas reuse them.

export const languages = ["en", "vi"] as const;
export const roles = ["user", "admin"] as const;
export const songRequestStatuses = ["pending", "approved", "rejected"] as const;
export const jobStatuses = ["queued", "processing", "done", "failed"] as const;

export type Language = (typeof languages)[number];
export type Role = (typeof roles)[number];
export type SongRequestStatus = (typeof songRequestStatuses)[number];
export type JobStatus = (typeof jobStatuses)[number];

export interface Profile {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  role: Role;
  createdAt: Date;
}

interface SongBase {
  id: string;
  youtubeVideoId: string;
  title: string;
  artist: string;
  language: Language;
  thumbnailUrl: string;
  createdAt: Date;
  updatedAt: Date;
}

export type Song =
  (SongBase & { status: "processing" }) | (SongBase & { status: "ready"; durationSeconds: number });

export interface SongLyrics {
  songId: string;
  text: string;
}

export interface SongRequest {
  id: string;
  youtubeVideoId: string;
  requestedBy: string;
  title: string | null;
  artist: string | null;
  status: SongRequestStatus;
  songId: string | null;
  createdAt: Date;
}

export interface Job {
  id: string;
  songId: string;
  status: JobStatus;
  error: string | null;
  attempts: number;
  createdAt: Date;
  updatedAt: Date;
}
