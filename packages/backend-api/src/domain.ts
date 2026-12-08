// Domain models: what the app works with. camelCase, Dates, no storage paths.
// The domain owns the allowed values; the DTO schemas reuse them.

export const languages = ["en", "vi"] as const;
export const roles = ["user", "admin"] as const;

export type Language = (typeof languages)[number];
export type Role = (typeof roles)[number];

/** `name` and `avatarUrl` come from Google; null when it didn't give them (D78). */
export type Profile = {
  id: string;
  role: Role;
  name: string | null;
  avatarUrl: string | null;
};

// INTERVIEW: domain = what the app uses. It never imports from dto.ts: the domain owns the allowed values, DTOs reuse them.
/** A published song: the only kind users see, so every field is present. `id` is its ISRC (D83). */
export type Song = {
  id: string;
  title: string;
  artist: string;
  language: Language;
  durationSeconds: number;
  /** The album cover, a square image (a signed link to the song's files, D81). */
  coverUrl: string;
  publishedAt: Date;
};

/** A karaoke room (D62): the host's screen plays the queue; every member adds songs. */
export type Room = {
  id: string;
  hostId: string;
};

/** A song in a room's queue. The first item is the one singing now. */
export type QueueItem = {
  id: string;
  song: Song;
};
