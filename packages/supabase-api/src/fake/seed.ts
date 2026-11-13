// Rows shaped like the database tables, so they can become supabase/seed.sql later.
// One song per pipeline stage, from the v1 samples.

export const userId = "eee75180-49b2-4e7b-887b-2ca1a9c7ba03";
export const otherUserId = "bcdb0ebd-d144-46bc-842a-9a0eaf2a2eb6";
export const adminId = "b522ab33-7a9c-41b7-9253-79c4ec193e7a";

export const songIds = {
  published: "4e85bfd1-0e9a-441a-8486-c6f0054edaf2",
  review: "f4ae10b5-3848-4b5f-938c-7517a613882e",
  alignmentFailed: "fb06c461-06f9-47cf-8464-6bab55c4e4c6",
  lyricsFailed: "866f996f-b1ad-4e62-b30d-027110a8e07c",
  audioRunning: "a2aabef7-888c-4e0c-b201-b3147dbb960e",
};

const at = (minute: number) => `2026-11-01T09:${String(minute).padStart(2, "0")}:00+00:00`;

const lyrics = {
  haiTrieuNam:
    "Anh cô đơn giữa tinh không này\nMuôn con sóng cuốn xô vào đây\nEm cô đơn giữa mênh mông người\nVà ta cô đơn đã hai triệu năm",
  chuyenDoDang:
    "Câu chuyện nghe suýt hay\nMột ai bắt tay đi tìm một hạnh phúc suýt tới\nCó một ai suýt vui\nMột ai đã kết hôn em trong đầu",
  tenTrom: "Ta là tên trộm\nĐánh cắp trái tim em",
};

const song = (
  id: string,
  youtubeVideoId: string,
  title: string,
  artist: string,
  done: { audio?: boolean; lyrics?: string; aligned?: boolean; published?: boolean },
) => {
  const file = (name: string) => `samples/${youtubeVideoId}/${name}`;
  return {
    id,
    youtube_video_id: youtubeVideoId,
    title,
    artist,
    language: "vi",
    duration_seconds: done.audio ? 217 : null,
    original_audio_path: done.audio ? file("original.mp3") : null,
    instrumental_path: done.audio ? file("instrumental.mp3") : null,
    vocals_path: done.audio ? file("vocals.mp3") : null,
    lyrics: done.lyrics ?? null,
    synced_lyrics_path: done.aligned ? file("karaoke.json") : null,
    published_at: done.published ? at(30) : null,
    created_at: at(0),
    updated_at: at(30),
  };
};

const job = (
  songId: string,
  step: string,
  status: string,
  minute: number,
  error: string | null = null,
) => ({
  id: crypto.randomUUID(),
  song_id: songId,
  step,
  status,
  error,
  created_at: at(minute),
  started_at: status === "queued" ? null : at(minute),
  finished_at: status === "succeeded" || status === "failed" ? at(minute + 1) : null,
});

const allStepsSucceeded = (songId: string) => [
  job(songId, "audio", "succeeded", 1),
  job(songId, "lyrics", "succeeded", 3),
  job(songId, "alignment", "succeeded", 5),
];

const request = (youtubeVideoId: string, requestedBy: string, minute: number) => ({
  id: crypto.randomUUID(),
  youtube_video_id: youtubeVideoId,
  requested_by: requestedBy,
  created_at: at(minute),
});

export const createSeed = () => ({
  profiles: [
    { id: userId, role: "user" },
    { id: otherUserId, role: "user" },
    { id: adminId, role: "admin" },
  ],
  songs: [
    song(songIds.published, "LSMDNL4n0kM", "Hai Triệu Năm", "Đen", {
      audio: true,
      lyrics: lyrics.haiTrieuNam,
      aligned: true,
      published: true,
    }),
    song(songIds.review, "o1RG7x4-WXM", "Chuyện Dở Dang", "Ngọt", {
      audio: true,
      lyrics: lyrics.chuyenDoDang,
      aligned: true,
    }),
    song(songIds.alignmentFailed, "lpXf305Qd_8", "Tên Trộm", "Lope Dope", {
      audio: true,
      lyrics: lyrics.tenTrom,
    }),
    song(songIds.lyricsFailed, "nHxXzMDmSEQ", "Beertalks", "Cá Hồi Hoang", { audio: true }),
    song(songIds.audioRunning, "gq5rusq-u2s", "Ngã Tư Không Đèn", "Trang", {}),
  ],
  jobs: [
    ...allStepsSucceeded(songIds.published),
    ...allStepsSucceeded(songIds.review),
    job(songIds.alignmentFailed, "audio", "succeeded", 1),
    job(songIds.alignmentFailed, "lyrics", "succeeded", 3),
    job(songIds.alignmentFailed, "alignment", "failed", 5, "align subprocess exited with code 1"),
    job(songIds.lyricsFailed, "audio", "succeeded", 1),
    job(
      songIds.lyricsFailed,
      "lyrics",
      "failed",
      3,
      "No lyrics found on LRCLIB for 'Cá Hồi Hoang — Beertalks'",
    ),
    job(songIds.audioRunning, "audio", "running", 1),
  ],
  songRequests: [
    request("HrkPWpB4JFg", userId, 10),
    request("HrkPWpB4JFg", otherUserId, 12),
    request("PeQqjlu1zp8", otherUserId, 11),
    // Already a song: hidden from the open requests.
    request("LSMDNL4n0kM", otherUserId, 13),
  ],
});
