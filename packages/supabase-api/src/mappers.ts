import type { Job, Profile, Song, SongLyrics, SongRequest } from "./domain";
import type { JobRow, ProfileRow, SongLyricsRow, SongRequestRow, SongRow } from "./dto";

export const toProfile = (row: ProfileRow): Profile => ({
  id: row.id,
  displayName: row.display_name,
  avatarUrl: row.avatar_url,
  role: row.role,
  createdAt: new Date(row.created_at),
});

export const toSong = (row: SongRow): Song => {
  const base = {
    id: row.id,
    youtubeVideoId: row.youtube_video_id,
    title: row.title,
    artist: row.artist,
    language: row.language,
    // YouTube hosts the thumbnail, so we store nothing.
    thumbnailUrl: `https://i.ytimg.com/vi/${row.youtube_video_id}/mqdefault.jpg`,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
  return row.status === "ready"
    ? { ...base, status: "ready", durationSeconds: row.duration_seconds }
    : { ...base, status: "processing" };
};

export const toSongLyrics = (row: SongLyricsRow): SongLyrics => ({
  songId: row.song_id,
  text: row.text,
});

export const toSongRequest = (row: SongRequestRow): SongRequest => ({
  id: row.id,
  youtubeVideoId: row.youtube_video_id,
  requestedBy: row.requested_by,
  title: row.title,
  artist: row.artist,
  status: row.status,
  songId: row.song_id,
  createdAt: new Date(row.created_at),
});

export const toJob = (row: JobRow): Job => ({
  id: row.id,
  songId: row.song_id,
  status: row.status,
  error: row.error,
  attempts: row.attempts,
  createdAt: new Date(row.created_at),
  updatedAt: new Date(row.updated_at),
});
