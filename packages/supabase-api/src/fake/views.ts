import type { PipelineStep, SongStage } from "../domain";
import type { AdminSongRow, JobRow, OpenRequestRow, SongRequestRow, SongRow } from "../dto";

// The two admin views, computed the same way the SQL views will compute them.

const isDone: Record<PipelineStep, (song: SongRow) => boolean> = {
  audio: (s) =>
    s.duration_seconds !== null &&
    s.original_audio_path !== null &&
    s.instrumental_path !== null &&
    s.vocals_path !== null,
  lyrics: (s) => s.lyrics !== null,
  alignment: (s) => s.synced_lyrics_path !== null,
};

/** The first step whose output is missing; else review, or published. */
export const stageOf = (song: SongRow): SongStage => {
  if (song.published_at !== null) return "published";
  if (!isDone.audio(song)) return "audio";
  if (!isDone.lyrics(song)) return "lyrics";
  if (!isDone.alignment(song)) return "alignment";
  return "review";
};

export const isPipelineStep = (stage: SongStage): stage is PipelineStep =>
  stage === "audio" || stage === "lyrics" || stage === "alignment";

/** View `admin_songs`. Jobs are in insertion order, so the last match is the latest. */
export const toAdminSongRow = (song: SongRow, jobs: JobRow[]): AdminSongRow => {
  const stage = stageOf(song);
  const currentJob = isPipelineStep(stage)
    ? jobs.findLast((j) => j.song_id === song.id && j.step === stage)
    : undefined;
  return {
    id: song.id,
    youtube_video_id: song.youtube_video_id,
    title: song.title,
    artist: song.artist,
    language: song.language,
    duration_seconds: song.duration_seconds,
    published_at: song.published_at,
    updated_at: song.updated_at,
    stage,
    current_job_status: currentJob?.status ?? null,
    current_job_error: currentJob?.error ?? null,
  };
};

/** View `admin_open_requests`: grouped by video, without videos that already have a song. */
export const toOpenRequestRows = (
  requests: SongRequestRow[],
  songs: SongRow[],
): OpenRequestRow[] => {
  const songVideoIds = new Set(songs.map((s) => s.youtube_video_id));
  const groups = Map.groupBy(
    requests.filter((r) => !songVideoIds.has(r.youtube_video_id)),
    (r) => r.youtube_video_id,
  );
  return [...groups].map(([youtubeVideoId, group]) => {
    const times = group.map((r) => r.created_at).sort();
    return {
      youtube_video_id: youtubeVideoId,
      request_count: group.length,
      first_requested_at: times[0] ?? "",
      last_requested_at: times.at(-1) ?? "",
    };
  });
};
