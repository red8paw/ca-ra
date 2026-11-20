// Domain models: what the app works with. camelCase, Dates, no storage paths.
// The domain owns the allowed values; the DTO schemas reuse them.

export const languages = ["en", "vi"] as const;
export const roles = ["user", "admin"] as const;
export const pipelineSteps = ["audio", "lyrics", "alignment"] as const;
export const jobStatuses = ["queued", "running", "succeeded", "failed"] as const;
export const songStages = [...pipelineSteps, "review", "published"] as const;

export type Language = (typeof languages)[number];
export type Role = (typeof roles)[number];
/** audio = download + separate stems; lyrics = find plain lyrics; alignment = synced lyrics. */
export type PipelineStep = (typeof pipelineSteps)[number];
export type JobStatus = (typeof jobStatuses)[number];
/** The first step whose output is missing; then review (admin checks) and published. */
export type SongStage = (typeof songStages)[number];

export const isPipelineStep = (stage: SongStage): stage is PipelineStep =>
  stage === "audio" || stage === "lyrics" || stage === "alignment";

/**
 * A responsive image: `src` is the smallest candidate, and `width` × `height` its size (16:9). `srcSet`'s large
 * files can be missing; `fallbackSrcSet` has only files that almost always exist.
 */
export type Thumbnail = {
  src: string;
  srcSet: string;
  fallbackSrcSet: string;
  width: number;
  height: number;
};

/** `name` and `avatarUrl` come from Google; null when it didn't give them (D78). */
export type Profile = {
  id: string;
  role: Role;
  name: string | null;
  avatarUrl: string | null;
};

// INTERVIEW: domain = what the app uses. It never imports from dto.ts: the domain owns the allowed values, DTOs reuse them.
/** A published song: the only kind users see, so every field is present. */
export type Song = {
  id: string;
  youtubeVideoId: string;
  title: string;
  artist: string;
  language: Language;
  durationSeconds: number;
  thumbnail: Thumbnail;
  publishedAt: Date;
};

export type SongRequest = {
  id: string;
  youtubeVideoId: string;
  createdAt: Date;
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

/** Requests grouped by video, for videos that have no song yet. */
export type OpenRequest = {
  youtubeVideoId: string;
  thumbnail: Thumbnail;
  requestCount: number;
  firstRequestedAt: Date;
  lastRequestedAt: Date;
};

export type Job = {
  id: string;
  songId: string;
  step: PipelineStep;
  status: JobStatus;
  error: string | null;
  createdAt: Date;
  startedAt: Date | null;
  finishedAt: Date | null;
};

/** A song as the admin sees it: any stage, with the latest job of its current step. */
export type AdminSong = {
  id: string;
  youtubeVideoId: string;
  title: string;
  artist: string;
  language: Language;
  durationSeconds: number | null;
  thumbnail: Thumbnail;
  stage: SongStage;
  currentJob: { status: JobStatus; error: string | null } | null;
  publishedAt: Date | null;
  updatedAt: Date;
};
