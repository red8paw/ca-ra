// Rows shaped like the database tables, so they can become supabase/seed.sql later.

export const userId = "0b8a3c2e-1f4d-4e6a-9b7c-5d2e8f1a3c40";
export const adminId = "7e1d9c4b-3a2f-4b8e-8c6d-1f5a9e2b7d31";

const haiTrieuNamId = "5b0f6c1e-8d3a-4c2e-9f4b-2a6d1e7c3b90";
const chuyenDoDangId = "c3e7a9d1-6b2f-4f8a-a1c5-9d4e2b7f6a08";
const tenTromId = "9f2d4b6a-7c1e-4a3d-b8f5-3e6a1c9d2b74";

const createdAt = "2026-11-01T09:00:00+00:00";

export function createSeed() {
  return {
    profiles: [
      {
        id: userId,
        display_name: "Sam User",
        avatar_url: null,
        role: "user",
        created_at: createdAt,
      },
      {
        id: adminId,
        display_name: "Sam Admin",
        avatar_url: null,
        role: "admin",
        created_at: createdAt,
      },
    ],
    songs: [
      readySong(haiTrieuNamId, "LSMDNL4n0kM", "Hai Triệu Năm", "Đen", 217),
      readySong(chuyenDoDangId, "o1RG7x4-WXM", "Chuyện Dở Dang", "Ngọt", 212),
      {
        id: tenTromId,
        youtube_video_id: "lpXf305Qd_8",
        title: "Tên Trộm",
        artist: "Lope Dope",
        language: "vi",
        status: "processing",
        duration_seconds: null,
        instrumental_path: null,
        original_path: null,
        lyrics_path: null,
        created_at: createdAt,
        updated_at: createdAt,
      },
    ],
    songLyrics: [
      {
        song_id: haiTrieuNamId,
        text: "Anh cô đơn giữa tinh không này\nMuôn con sóng cuốn xô vào đây\nEm cô đơn giữa mênh mông người\nVà ta cô đơn đã hai triệu năm",
      },
      {
        song_id: chuyenDoDangId,
        text: "Câu chuyện nghe suýt hay\nMột ai bắt tay đi tìm một hạnh phúc suýt tới\nCó một ai suýt vui\nMột ai đã kết hôn em trong đầu",
      },
    ],
    songRequests: [
      {
        id: "2d6f8a1c-4b3e-4c7d-9a2f-6e1b8d3c5a97",
        youtube_video_id: "lpXf305Qd_8",
        requested_by: userId,
        title: "Tên Trộm",
        artist: "Lope Dope",
        status: "approved",
        song_id: tenTromId,
        created_at: createdAt,
      },
      {
        id: "8a4c2e6f-1d3b-4f9a-b7e5-2c8d6a1f4e39",
        youtube_video_id: "nHxXzMDmSEQ",
        requested_by: userId,
        title: "Beertalks",
        artist: "Cá Hồi Hoang",
        status: "pending",
        song_id: null,
        created_at: createdAt,
      },
      {
        // The YouTube title couldn't be read: the admin fills title and artist on approval.
        id: "f1b3d5a7-9c2e-4a6b-8d4f-7e9a1c3b5d62",
        youtube_video_id: "HrkPWpB4JFg",
        requested_by: userId,
        title: null,
        artist: null,
        status: "pending",
        song_id: null,
        created_at: createdAt,
      },
    ],
    jobs: [
      doneJob("4c8e2a6d-3b1f-4d7a-9e5c-8a2f6d1b3e40", haiTrieuNamId),
      doneJob("6e2a4c8f-5d3b-4f9c-a1e7-3b5d9f2a6c81", chuyenDoDangId),
      {
        id: "a9c1e3b5-7d2f-4b6a-8c4e-1f3a5d7b9e12",
        song_id: tenTromId,
        status: "failed",
        error: "align subprocess exited with code 1",
        attempts: 1,
        created_at: createdAt,
        updated_at: createdAt,
      },
    ],
  };
}

function readySong(
  id: string,
  youtubeVideoId: string,
  title: string,
  artist: string,
  durationSeconds: number,
) {
  return {
    id,
    youtube_video_id: youtubeVideoId,
    title,
    artist,
    language: "vi",
    status: "ready",
    duration_seconds: durationSeconds,
    instrumental_path: `samples/${youtubeVideoId}/instrumental.mp3`,
    original_path: `samples/${youtubeVideoId}/original.mp3`,
    lyrics_path: `samples/${youtubeVideoId}/karaoke.json`,
    created_at: createdAt,
    updated_at: createdAt,
  };
}

function doneJob(id: string, songId: string) {
  return {
    id,
    song_id: songId,
    status: "done",
    error: null,
    attempts: 1,
    created_at: createdAt,
    updated_at: createdAt,
  };
}
