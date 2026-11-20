import { expect, test } from "vitest";
import { guessSongInfo } from "./guess-song-info";

// Real oEmbed answers (2026-11-16) for the sample songs.
test.each([
  ["Ed Sheeran - Perfect (Official Music Video)", "Ed Sheeran", "Perfect", "Ed Sheeran", "en"],
  [
    "TRANG x KHOA VŨ - 'Ngã Tư Không Đèn' (OFFICIAL MUSIC VIDEO)",
    "Nhạc của Trang",
    "Ngã Tư Không Đèn",
    "TRANG x KHOA VŨ",
    "vi",
  ],
  [
    "Đen ft. MIN - Bài Này Chill Phết (M/V)",
    "Đen Vâu Official",
    "Bài Này Chill Phết",
    "Đen ft. MIN",
    "vi",
  ],
  [
    "LẠC TRÔI | OFFICIAL MUSIC VIDEO | SƠN TÙNG M-TP",
    "Sơn Tùng M-TP Official",
    "Lạc Trôi",
    "Sơn Tùng M-TP",
    "vi",
  ],
  [
    "CHẠY NGAY ĐI | RUN NOW | SƠN TÙNG M-TP | Official Music Video",
    "Sơn Tùng M-TP Official",
    "Chạy Ngay Đi",
    "Sơn Tùng M-TP",
    "vi",
  ],
  ["LOPE DOPE - TÊN TRỘM (Official Lyrics Video)", "Lope Dope", "Tên Trộm", "Lope Dope", "vi"],
  ["Rồi Mai Tôi Đưa Em", "Tuấn Ngọc - Topic", "Rồi Mai Tôi Đưa Em", "Tuấn Ngọc", "vi"],
  [
    "Rick Astley - Never Gonna Give You Up (Official Video) (4K Remaster)",
    "Rick Astley",
    "Never Gonna Give You Up",
    "Rick Astley",
    "en",
  ],
  ["Adele - Hello [Official Audio]", "AdeleVEVO", "Hello", "Adele", "en"],
  ["Beyoncé - Halo (feat. Someone)", "Beyoncé", "Halo", "Beyoncé feat. Someone", "en"],
  // "Title - Artist": the part that matches the channel is the artist.
  ["Thức Giấc - Da LAB (Official Music Video)", "Da LAB Official", "Thức Giấc", "Da LAB", "vi"],
  // No channel match: the part with several performers is the artist; marketing after it goes.
  [
    "Nhường Lại Nỗi Đau - Ngân Ngân x Jin Tuấn Nam - MV OFFICIAL HOT TIKTOK",
    "Ngân Ngân Official",
    "Nhường Lại Nỗi Đau",
    "Ngân Ngân x Jin Tuấn Nam",
    "vi",
  ],
  // A feature after the brackets moves to the artist.
  [
    "Travis Scott - SICKO MODE (Official Video) ft. Drake",
    "Travis Scott",
    "Sicko Mode",
    "Travis Scott ft. Drake",
    "en",
  ],
  ["Em - Huỳnh Thật Bolero (MV OFFICIAL)", "Huỳnh Thật Bolero", "Em", "Huỳnh Thật", "vi"],
  // Known miss: no sign which part is the artist, so "Artist - Title" is assumed. The admin swaps them.
  [
    "Cause I Love You - Noo Phước Thịnh [Official Music Video]",
    "Sony Music Entertainment Vietnam",
    "Noo Phước Thịnh",
    "Cause I Love You",
    "vi",
  ],
])("%s · %s → %s / %s (%s)", (title, channel, songTitle, artist, language) => {
  expect(guessSongInfo({ title, channel })).toEqual({ title: songTitle, artist, language });
});
