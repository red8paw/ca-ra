import type { Profile, QueueItem, Room, Song } from "./domain";
import type { ProfileRow, PublishedSongRow, QueueEntryRow, RoomRow, UserMetadata } from "./dto";

export const toProfile = (row: ProfileRow, user: UserMetadata): Profile => ({
  id: row.id,
  role: row.role,
  name: user.full_name ?? null,
  avatarUrl: user.avatar_url ?? null,
});

/** The cover's link for its path: signed for the real project (D81), a sample for the fake. */
export type CoverUrl = (coverPath: string) => string;

// INTERVIEW: mapper = DTO → domain: camelCase, Date, a cover link instead of a storage path; paths never reach the UI.
export const toSong = (row: PublishedSongRow, coverUrl: CoverUrl): Song => ({
  id: row.id,
  title: row.title,
  artist: row.artist,
  language: row.language,
  durationSeconds: row.duration_seconds,
  coverUrl: coverUrl(row.cover_path),
  publishedAt: new Date(row.published_at),
});

export const toRoom = (row: RoomRow): Room => ({ id: row.id, hostId: row.host_id });

export const toQueueItem = (row: QueueEntryRow, coverUrl: CoverUrl): QueueItem => ({
  id: row.id,
  song: toSong(row.song, coverUrl),
});
