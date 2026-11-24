import type {
  AdminSong,
  Job,
  OpenRequest,
  Profile,
  QueueItem,
  Room,
  Song,
  SongRequest,
  Thumbnail,
} from "./domain";
import type {
  AdminSongRow,
  JobRow,
  OpenRequestRow,
  ProfileRow,
  PublishedSongRow,
  QueueEntryRow,
  RoomRow,
  SongRequestRow,
  UserMetadata,
} from "./dto";

// YouTube hosts the thumbnails, so we store nothing (D50). mqdefault and hqdefault exist for almost every video;
// sddefault is missing for some videos (the image then uses `fallbackSrcSet`).
// hqdefault and sddefault are 4:3 with black bars, which `object-fit: cover` in a 16:9 box crops away.
const toThumbnail = (youtubeVideoId: string): Thumbnail => {
  const url = (name: string) => `https://i.ytimg.com/vi/${youtubeVideoId}/${name}.jpg`;
  const fallbackSrcSet = `${url("mqdefault")} 320w, ${url("hqdefault")} 480w`;
  return {
    src: url("mqdefault"),
    srcSet: `${fallbackSrcSet}, ${url("sddefault")} 640w`,
    fallbackSrcSet,
    width: 320,
    height: 180,
  };
};

const toDateOrNull = (value: string | null) => (value === null ? null : new Date(value));

export const toProfile = (row: ProfileRow, user: UserMetadata): Profile => ({
  id: row.id,
  role: row.role,
  name: user.full_name ?? null,
  avatarUrl: user.avatar_url ?? null,
});

// INTERVIEW: mapper = DTO → domain: camelCase, Date, a thumbnail instead of a raw id; storage paths never reach the UI.
export const toSong = (row: PublishedSongRow): Song => ({
  id: row.id,
  youtubeVideoId: row.youtube_video_id,
  title: row.title,
  artist: row.artist,
  language: row.language,
  durationSeconds: row.duration_seconds,
  thumbnail: toThumbnail(row.youtube_video_id),
  publishedAt: new Date(row.published_at),
});

export const toSongRequest = (row: SongRequestRow): SongRequest => ({
  id: row.id,
  youtubeVideoId: row.youtube_video_id,
  createdAt: new Date(row.created_at),
});

export const toRoom = (row: RoomRow): Room => ({ id: row.id, hostId: row.host_id });

export const toQueueItem = (row: QueueEntryRow): QueueItem => ({
  id: row.id,
  song: toSong(row.song),
});

export const toOpenRequest = (row: OpenRequestRow): OpenRequest => ({
  youtubeVideoId: row.youtube_video_id,
  thumbnail: toThumbnail(row.youtube_video_id),
  requestCount: row.request_count,
  firstRequestedAt: new Date(row.first_requested_at),
  lastRequestedAt: new Date(row.last_requested_at),
});

export const toJob = (row: JobRow): Job => ({
  id: row.id,
  songId: row.song_id,
  step: row.step,
  status: row.status,
  error: row.error,
  createdAt: new Date(row.created_at),
  startedAt: toDateOrNull(row.started_at),
  finishedAt: toDateOrNull(row.finished_at),
});

export const toAdminSong = (row: AdminSongRow): AdminSong => ({
  id: row.id,
  youtubeVideoId: row.youtube_video_id,
  title: row.title,
  artist: row.artist,
  language: row.language,
  durationSeconds: row.duration_seconds,
  thumbnail: toThumbnail(row.youtube_video_id),
  stage: row.stage,
  currentJob:
    row.current_job_status === null
      ? null
      : { status: row.current_job_status, error: row.current_job_error },
  publishedAt: toDateOrNull(row.published_at),
  updatedAt: new Date(row.updated_at),
});
