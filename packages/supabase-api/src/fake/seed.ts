// Rows shaped like the database tables, so they can become supabase/seed.sql later.
// One song per pipeline stage, from the v1 samples, plus published songs to search.

import { seedLyrics } from "./seed-lyrics";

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

const song = (
  id: string,
  youtubeVideoId: string,
  title: string,
  artist: string,
  done: { durationSeconds?: number; lyrics?: string; aligned?: boolean; published?: boolean },
) => {
  const audio = done.durationSeconds !== undefined;
  const file = (name: string) => `samples/${youtubeVideoId}/${name}`;
  return {
    id,
    youtube_video_id: youtubeVideoId,
    title,
    artist,
    language: "vi",
    duration_seconds: done.durationSeconds ?? null,
    original_audio_path: audio ? file("original.mp3") : null,
    instrumental_path: audio ? file("instrumental.mp3") : null,
    vocals_path: audio ? file("vocals.mp3") : null,
    lyrics: done.lyrics ?? null,
    synced_lyrics_path: done.aligned ? file("karaoke.json") : null,
    published_at: done.published ? at(30) : null,
    created_at: at(0),
    updated_at: at(30),
  };
};

// D30 has only 2 samples, so these real songs (title, artist, video id) play the published sample.
export const searchSong = (
  id: string,
  youtubeVideoId: string,
  title: string,
  artist: string,
  language: string,
) => ({
  ...song(id, "gq5rusq-u2s", title, artist, {
    durationSeconds: 222,
    lyrics: seedLyrics.ngaTuKhongDen,
    aligned: true,
    published: true,
  }),
  youtube_video_id: youtubeVideoId,
  language,
});

const searchSongs = [
  searchSong(
    "81689398-eda7-4c11-b1a8-0ebc4497b60b",
    "Llw9Q6akRo4",
    "Lạc Trôi",
    "Sơn Tùng M-TP",
    "vi",
  ),
  searchSong(
    "75d3847c-45d1-4280-a215-80fb5f52f242",
    "FN7ALfpGxiI",
    "Nơi Này Có Anh",
    "Sơn Tùng M-TP",
    "vi",
  ),
  searchSong(
    "2156f635-e463-44f9-8551-b9169ee2bcbd",
    "32sYGCOYJUM",
    "Chạy Ngay Đi",
    "Sơn Tùng M-TP",
    "vi",
  ),
  searchSong(
    "3e14ded7-5431-4de4-ad45-2a6c7b399ea3",
    "vTJdVE_gjI0",
    "Đi Về Nhà",
    "Đen, JustaTee",
    "vi",
  ),
  searchSong(
    "e02e6bb7-0602-42d4-9cad-0a78c3de0448",
    "ddaEtFOsFeM",
    "Bài Này Chill Phết",
    "Đen, MIN",
    "vi",
  ),
  searchSong(
    "ed9bdd69-fcbb-45d5-ad41-cc2ca1161c75",
    "JGwWNGJdvx8",
    "Shape of You",
    "Ed Sheeran",
    "en",
  ),
  searchSong("844a713e-9a13-493c-80e3-04d6516fe98a", "2Vv-BfVoq4g", "Perfect", "Ed Sheeran", "en"),
  searchSong(
    "7e4caddc-6e51-40ed-b80c-55c2d178c887",
    "hLQl3WQQoQ0",
    "Someone Like You",
    "Adele",
    "en",
  ),
];

export const searchSongIds = searchSongs.map((s) => s.id);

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
  // auth.users: the fake has no photos (D78), so the UI shows the first letter.
  users: [
    { id: userId, user_metadata: { full_name: "Sam Doan" } },
    { id: otherUserId, user_metadata: { full_name: "Minh Trần" } },
    // A long Vietnamese name: the dev default (admin) shows the long-text case.
    { id: adminId, user_metadata: { full_name: "Nguyễn Hoàng Bảo Ngọc Thanh" } },
  ],
  profiles: [
    { id: userId, role: "user" },
    { id: otherUserId, role: "user" },
    { id: adminId, role: "admin" },
  ],
  songs: [
    song(songIds.published, "gq5rusq-u2s", "Ngã Tư Không Đèn", "Trang", {
      durationSeconds: 222,
      lyrics: seedLyrics.ngaTuKhongDen,
      aligned: true,
      published: true,
    }),
    song(songIds.review, "o1RG7x4-WXM", "Chuyện Dở Dang", "Ngọt", {
      durationSeconds: 212,
      lyrics: seedLyrics.chuyenDoDang,
      aligned: true,
    }),
    song(songIds.alignmentFailed, "lpXf305Qd_8", "Tên Trộm", "Lope Dope", {
      durationSeconds: 271,
      lyrics: seedLyrics.tenTrom,
    }),
    song(songIds.lyricsFailed, "nHxXzMDmSEQ", "Beertalks", "Cá Hồi Hoang", {
      durationSeconds: 184,
    }),
    song(songIds.audioRunning, "LSMDNL4n0kM", "Hai Triệu Năm", "Đen", {}),
    ...searchSongs,
  ],
  jobs: [
    ...allStepsSucceeded(songIds.published),
    ...allStepsSucceeded(songIds.review),
    ...searchSongIds.flatMap(allStepsSucceeded),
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
    // Real videos, one per case of the admin's song guess (D59), to try it in dev.
    ...[
      "09R8_2nJtjg", // Maroon 5 - Sugar (Official Music Video): Artist - Title
      "R3trO4a49go", // Thức Giấc - Da LAB: Title - Artist, the channel tells
      "abPmZCZZrFA", // SƠN TÙNG M-TP | ĐỪNG LÀM TRÁI TIM ANH ĐAU | OFFICIAL MUSIC VIDEO
      "WcdVPbfF__8", // Nhường Lại Nỗi Đau - Ngân Ngân x Jin Tuấn Nam: several performers tell
      "rtviC6i42bc", // Đếm Ngày Xa Em | Only C ft. Lou Hoàng | Official MV | …
      "6ONRf7h3Mdk", // Travis Scott - SICKO MODE (Official Video) ft. Drake
      "UxxajLWwzqY", // Icona Pop - I Love It (feat. Charli XCX) [OFFICIAL VIDEO]
      "k5zpLhAnuP4", // Em - Huỳnh Thật Bolero
      "_E-7A81Ac8U", // Known miss: Cause I Love You - Noo Phước Thịnh (reversed)
      "okz5RIZRT0U", // Known miss: MONO - Waiting For You (language en)
      "CulBRA4HFgk", // Known miss: Đỉnh của đỉnh - Rhymastic, … | Theme Song RAP VIỆT
      "deleted0000", // Not a video: "Not available on YouTube"
    ].map((videoId, index) => request(videoId, otherUserId, 20 + index)),
  ],
});
