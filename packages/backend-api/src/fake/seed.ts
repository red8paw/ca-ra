// Rows shaped like the database tables, so they can become supabase/seed.sql later.
// One published song and one that isn't, from the v1 samples, plus published songs to search.

import { seedLyrics } from "./seed-lyrics";

export const userId = "eee75180-49b2-4e7b-887b-2ca1a9c7ba03";
export const otherUserId = "bcdb0ebd-d144-46bc-842a-9a0eaf2a2eb6";
export const adminId = "b522ab33-7a9c-41b7-9253-79c4ec193e7a";

// Made-up ISRCs: "XX" is no country's code, so a test song never clashes with a real one (D83). The
// contract tests use these ids on the real project too (D46).
export const songIds = {
  published: "XXTST2600001",
  unpublished: "XXTST2600002",
};

const at = (minute: number) => `2026-11-01T09:${String(minute).padStart(2, "0")}:00+00:00`;

/** A song row. `sample`: the folder of its audio and timings in the samples bucket (D30). */
const song = (
  id: string,
  sample: string,
  title: string,
  artist: string,
  language: string,
  {
    durationSeconds,
    lyrics,
    published,
  }: { durationSeconds: number; lyrics: string; published: boolean },
) => {
  const file = (name: string) => `samples/${sample}/${name}`;
  return {
    id,
    title,
    artist,
    language,
    duration_seconds: durationSeconds,
    lyrics,
    original_audio_path: file("original.mp3"),
    instrumental_path: file("instrumental.mp3"),
    vocals_path: file("vocals.mp3"),
    synced_lyrics_path: file("karaoke.json"),
    // The fake draws its covers (fake-api.ts): only the path's text matters.
    cover_path: `${id}/cover.jpg`,
    published_at: published ? at(30) : null,
    created_at: at(0),
    updated_at: at(30),
  };
};

// D30 has only 2 samples, so these real songs (title, artist) play the published sample.
export const searchSong = (id: string, title: string, artist: string, language: string) =>
  song(id, "gq5rusq-u2s", title, artist, language, {
    durationSeconds: 222,
    lyrics: seedLyrics.ngaTuKhongDen,
    published: true,
  });

const searchSongs = [
  searchSong("XXSRC2600001", "Lạc Trôi", "Sơn Tùng M-TP", "vi"),
  searchSong("XXSRC2600002", "Nơi Này Có Anh", "Sơn Tùng M-TP", "vi"),
  searchSong("XXSRC2600003", "Chạy Ngay Đi", "Sơn Tùng M-TP", "vi"),
  searchSong("XXSRC2600004", "Đi Về Nhà", "Đen, JustaTee", "vi"),
  searchSong("XXSRC2600005", "Bài Này Chill Phết", "Đen, MIN", "vi"),
  searchSong("XXSRC2600006", "Shape of You", "Ed Sheeran", "en"),
  searchSong("XXSRC2600007", "Perfect", "Ed Sheeran", "en"),
  searchSong("XXSRC2600008", "Someone Like You", "Adele", "en"),
];

export const createSeed = () => ({
  // auth.users: the fake has no photos (D78), so the UI shows the first letter.
  users: [
    // A long Vietnamese name: the dev app signs in as this user, so it shows the long-text case.
    { id: userId, user_metadata: { full_name: "Nguyễn Hoàng Bảo Ngọc Thanh" } },
    { id: otherUserId, user_metadata: { full_name: "Minh Trần" } },
    { id: adminId, user_metadata: { full_name: "Sam Doan" } },
  ],
  profiles: [
    { id: userId, role: "user" },
    { id: otherUserId, role: "user" },
    { id: adminId, role: "admin" },
  ],
  songs: [
    song(songIds.published, "gq5rusq-u2s", "Ngã Tư Không Đèn", "Trang", "vi", {
      durationSeconds: 222,
      lyrics: seedLyrics.ngaTuKhongDen,
      published: true,
    }),
    song(songIds.unpublished, "o1RG7x4-WXM", "Chuyện Dở Dang", "Ngọt", "vi", {
      durationSeconds: 212,
      lyrics: seedLyrics.chuyenDoDang,
      published: false,
    }),
    ...searchSongs,
  ],
});
