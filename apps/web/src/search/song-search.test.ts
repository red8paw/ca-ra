import type { Song } from "@ca-ra/supabase-api";
import { describe, expect, test } from "vitest";
import { createSongSearch } from "./song-search";

const song = (title: string, artist: string): Song => ({
  id: title,
  youtubeVideoId: "aaaaaaaaaaa",
  title,
  artist,
  language: "vi",
  durationSeconds: 200,
  thumbnailUrl: "",
  publishedAt: new Date("2026-11-01"),
});

const search = createSongSearch([
  song("Lạc Trôi", "Sơn Tùng M-TP"),
  song("Nơi Này Có Anh", "Sơn Tùng M-TP"),
  song("Đi Về Nhà", "Đen, JustaTee"),
  song("Đen Đá Không Đường", "AMEE"),
  song("Shape of You", "Ed Sheeran"),
  song("Perfect", "Ed Sheeran"),
  song("Someone Like You", "Adele"),
]);

const titles = (query: string) => search(query).map((match) => match.song.title);

describe("finds", () => {
  test.each([
    ["without accents", "lac troi", "Lạc Trôi"],
    ["d for đ", "di ve nha", "Đi Về Nhà"],
    ["with accents", "Nơi này", "Nơi Này Có Anh"],
    ["a word not finished yet", "someone li", "Someone Like You"],
    ["one typo", "perfekt", "Perfect"],
    ["one typo in a 4-letter word", "lac troy", "Lạc Trôi"],
    ["two typos in an 8-letter word", "jutsatee", "Đi Về Nhà"],
    ["by artist and title together", "adele you", "Someone Like You"],
  ])("%s: %s", (_, query, title) => {
    expect(titles(query)).toContain(title);
  });
});

describe("ranks", () => {
  test("every song of an artist", () => {
    expect(titles("son tung").toSorted()).toEqual(["Lạc Trôi", "Nơi Này Có Anh"]);
  });

  test("a title match above an artist match", () => {
    expect(titles("den")).toEqual(["Đen Đá Không Đường", "Đi Về Nhà"]);
  });

  test("the song that matches more words first", () => {
    expect(titles("ed sheeran shape")).toEqual(["Shape of You"]);
    expect(titles("you")[0]).toBe("Shape of You");
  });
});

describe("finds nothing", () => {
  test.each([
    ["an empty query", ""],
    ["only spaces", "   "],
    ["a word in no song", "xyz"],
    ["a typo in a 3-letter word", "laf troi"],
    ["two typos in a 7-letter word", "shereen"],
    ["one word that matches nothing", "lac troi xyz"],
  ])("%s", (_, query) => {
    expect(search(query)).toEqual([]);
  });
});
