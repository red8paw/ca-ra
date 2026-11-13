import { z } from "zod";
import { jobStatuses, languages, roles, songRequestStatuses } from "./domain";

// DTOs: rows exactly as PostgREST returns them. z.object strips unknown keys, so a new
// column in the database never breaks the client. Only columns the frontend reads are listed.

// Postgres timestamptz comes back as "2026-11-13T03:28:24.123456+00:00".
const timestamp = z.iso.datetime({ offset: true });
const youtubeVideoId = z.string().regex(/^[\w-]{11}$/);

const language = z.enum(languages);

export const profileRowSchema = z.object({
  id: z.uuid(),
  display_name: z.string(),
  avatar_url: z.url().nullable(),
  role: z.enum(roles),
  created_at: timestamp,
});

const songRowBase = {
  id: z.uuid(),
  youtube_video_id: youtubeVideoId,
  title: z.string().min(1),
  artist: z.string().min(1),
  language,
  created_at: timestamp,
  updated_at: timestamp,
};

// Mirrors the table's check constraint: a ready song has a duration and all file paths.
export const songRowSchema = z.discriminatedUnion("status", [
  z.object({
    ...songRowBase,
    status: z.literal("processing"),
    duration_seconds: z.number().positive().nullable(),
    instrumental_path: z.string().nullable(),
    original_path: z.string().nullable(),
    synced_lyrics_path: z.string().nullable(),
  }),
  z.object({
    ...songRowBase,
    status: z.literal("ready"),
    duration_seconds: z.number().positive(),
    instrumental_path: z.string().min(1),
    original_path: z.string().min(1),
    synced_lyrics_path: z.string().min(1),
  }),
]);

export const songLyricsRowSchema = z.object({
  song_id: z.uuid(),
  text: z.string(),
});

export const songRequestRowSchema = z.object({
  id: z.uuid(),
  youtube_video_id: youtubeVideoId,
  requested_by: z.uuid(),
  // Filled from the YouTube title when possible; the admin fills them on approval otherwise.
  title: z.string().nullable(),
  artist: z.string().nullable(),
  status: z.enum(songRequestStatuses),
  song_id: z.uuid().nullable(),
  created_at: timestamp,
});

export const jobRowSchema = z.object({
  id: z.uuid(),
  song_id: z.uuid(),
  status: z.enum(jobStatuses),
  error: z.string().nullable(),
  attempts: z.int().nonnegative(),
  created_at: timestamp,
  updated_at: timestamp,
});

export type ProfileRow = z.infer<typeof profileRowSchema>;
export type SongRow = z.infer<typeof songRowSchema>;
export type SongLyricsRow = z.infer<typeof songLyricsRowSchema>;
export type SongRequestRow = z.infer<typeof songRequestRowSchema>;
export type JobRow = z.infer<typeof jobRowSchema>;
