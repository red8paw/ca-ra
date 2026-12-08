import { z } from "zod";
import { languages, roles } from "./domain";

// DTOs: rows exactly as PostgREST returns them. z.object strips unknown keys, so a new
// column in the database never breaks the client.

// Postgres timestamptz comes back as "2026-11-13T03:28:24.123456+00:00".
const timestamp = z.iso.datetime({ offset: true });
/** A song's id: its ISRC, upper case (D83). Same rule as the check constraint on songs.id. */
export const isrcPattern = "[A-Z]{2}[A-Z0-9]{3}[0-9]{7}";
export const isrc = z.string().regex(new RegExp(`^${isrcPattern}$`));
const language = z.enum(languages);

// ---- Tables: one schema per table, every column. ----

export const profileRowSchema = z.object({
  id: z.uuid(),
  role: z.enum(roles),
});

// ---- Auth: what Google gives Supabase Auth (D78). Lenient: a bad value hides it, never blocks sign-in. ----

export const userMetadataSchema = z.object({
  full_name: z.string().trim().min(1).optional().catch(undefined),
  avatar_url: z
    .url({ protocol: /^https$/ })
    .optional()
    .catch(undefined),
});

// INTERVIEW: DTO = the row exactly as PostgREST returns it (snake_case, storage paths). zod checks it at runtime: TS types vanish after build.
/** A song from the library pipeline (D83): every file is there before the row is. */
export const songRowSchema = z.object({
  id: isrc,
  title: z.string().min(1),
  artist: z.string().min(1),
  language,
  duration_seconds: z.int().positive(),
  lyrics: z.string().min(1),
  original_audio_path: z.string().min(1),
  instrumental_path: z.string().min(1),
  vocals_path: z.string().min(1),
  synced_lyrics_path: z.string().min(1),
  cover_path: z.string().min(1),
  published_at: timestamp.nullable(),
  created_at: timestamp,
  updated_at: timestamp,
});

// D53: a user's starred song.
export const favoriteRowSchema = z.object({
  user_id: z.uuid(),
  song_id: isrc,
  created_at: timestamp,
});

// D62: karaoke rooms and their queue.
export const roomRowSchema = z.object({
  id: z.uuid(),
  host_id: z.uuid(),
  created_at: timestamp,
});

export const roomMemberRowSchema = z.object({
  room_id: z.uuid(),
  user_id: z.uuid(),
  joined_at: timestamp,
});

export const queueItemRowSchema = z.object({
  id: z.uuid(),
  room_id: z.uuid(),
  song_id: isrc,
  added_by: z.uuid(),
  created_at: timestamp,
});

// ---- Read models: one schema per query or view, only what the screen needs. ----

// INTERVIEW: a read model: a published song MUST have published_at, so non-null here. A bad row fails here, not in the UI.
/** `songs` where `published_at is not null`. */
export const publishedSongRowSchema = songRowSchema
  .pick({
    id: true,
    title: true,
    artist: true,
    language: true,
    duration_seconds: true,
    cover_path: true,
  })
  .extend({ published_at: timestamp });

export const playbackFilesRowSchema = songRowSchema.pick({
  original_audio_path: true,
  instrumental_path: true,
  synced_lyrics_path: true,
});

/** `queue_items` with its published song, embedded by PostgREST. */
export const queueEntryRowSchema = queueItemRowSchema
  .pick({ id: true })
  .extend({ song: publishedSongRowSchema });

export type ProfileRow = z.infer<typeof profileRowSchema>;
export type UserMetadata = z.infer<typeof userMetadataSchema>;
export type SongRow = z.infer<typeof songRowSchema>;
export type FavoriteRow = z.infer<typeof favoriteRowSchema>;
export type RoomRow = z.infer<typeof roomRowSchema>;
export type RoomMemberRow = z.infer<typeof roomMemberRowSchema>;
export type QueueItemRow = z.infer<typeof queueItemRowSchema>;
export type QueueEntryRow = z.infer<typeof queueEntryRowSchema>;
export type PublishedSongRow = z.infer<typeof publishedSongRowSchema>;
export type PlaybackFilesRow = z.infer<typeof playbackFilesRowSchema>;
