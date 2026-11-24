import { z } from "zod";
import { jobStatuses, languages, pipelineSteps, roles, songStages } from "./domain";

// DTOs: rows exactly as PostgREST returns them. z.object strips unknown keys, so a new
// column in the database never breaks the client.

// Postgres timestamptz comes back as "2026-11-13T03:28:24.123456+00:00".
const timestamp = z.iso.datetime({ offset: true });
// Same rule as the check constraint on the tables.
const youtubeVideoId = z.string().regex(/^[\w-]{11}$/);
const language = z.enum(languages);
const step = z.enum(pipelineSteps);
const jobStatus = z.enum(jobStatuses);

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
export const songRowSchema = z.object({
  id: z.uuid(),
  youtube_video_id: youtubeVideoId,
  title: z.string().min(1),
  artist: z.string().min(1),
  language,
  duration_seconds: z.int().positive().nullable(),
  original_audio_path: z.string().nullable(),
  instrumental_path: z.string().nullable(),
  vocals_path: z.string().nullable(),
  lyrics: z.string().nullable(),
  synced_lyrics_path: z.string().nullable(),
  published_at: timestamp.nullable(),
  created_at: timestamp,
  updated_at: timestamp,
});

export const songRequestRowSchema = z.object({
  id: z.uuid(),
  youtube_video_id: youtubeVideoId,
  requested_by: z.uuid(),
  created_at: timestamp,
});

// D53: a user's starred song.
export const favoriteRowSchema = z.object({
  user_id: z.uuid(),
  song_id: z.uuid(),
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
  song_id: z.uuid(),
  added_by: z.uuid(),
  created_at: timestamp,
});

export const jobRowSchema = z.object({
  id: z.uuid(),
  song_id: z.uuid(),
  step,
  status: jobStatus,
  error: z.string().nullable(),
  created_at: timestamp,
  started_at: timestamp.nullable(),
  finished_at: timestamp.nullable(),
});

// ---- Read models: one schema per query or view, only what the screen needs. ----

// INTERVIEW: a read model: a published song MUST have duration + published_at, so non-null here. A bad row fails here, not in the UI.
/** `songs` where `published_at is not null`: the check constraint makes every field present. */
export const publishedSongRowSchema = songRowSchema
  .pick({ id: true, youtube_video_id: true, title: true, artist: true, language: true })
  .extend({ duration_seconds: z.int().positive(), published_at: timestamp });

export const playbackFilesRowSchema = z.object({
  original_audio_path: z.string().min(1),
  instrumental_path: z.string().min(1),
  synced_lyrics_path: z.string().min(1),
});

/** `queue_items` with its published song, embedded by PostgREST. */
export const queueEntryRowSchema = queueItemRowSchema
  .pick({ id: true })
  .extend({ song: publishedSongRowSchema });

/** View `admin_open_requests`. */
export const openRequestRowSchema = z.object({
  youtube_video_id: youtubeVideoId,
  request_count: z.int().positive(),
  first_requested_at: timestamp,
  last_requested_at: timestamp,
});

/** View `admin_songs`: the stage and the latest job of the current step are computed in SQL. */
export const adminSongRowSchema = songRowSchema
  .pick({
    id: true,
    youtube_video_id: true,
    title: true,
    artist: true,
    language: true,
    duration_seconds: true,
    published_at: true,
    updated_at: true,
  })
  .extend({
    stage: z.enum(songStages),
    current_job_status: jobStatus.nullable(),
    current_job_error: z.string().nullable(),
  });

export type ProfileRow = z.infer<typeof profileRowSchema>;
export type UserMetadata = z.infer<typeof userMetadataSchema>;
export type SongRow = z.infer<typeof songRowSchema>;
export type SongRequestRow = z.infer<typeof songRequestRowSchema>;
export type JobRow = z.infer<typeof jobRowSchema>;
export type FavoriteRow = z.infer<typeof favoriteRowSchema>;
export type RoomRow = z.infer<typeof roomRowSchema>;
export type RoomMemberRow = z.infer<typeof roomMemberRowSchema>;
export type QueueItemRow = z.infer<typeof queueItemRowSchema>;
export type QueueEntryRow = z.infer<typeof queueEntryRowSchema>;
export type PublishedSongRow = z.infer<typeof publishedSongRowSchema>;
export type PlaybackFilesRow = z.infer<typeof playbackFilesRowSchema>;
export type OpenRequestRow = z.infer<typeof openRequestRowSchema>;
export type AdminSongRow = z.infer<typeof adminSongRowSchema>;
