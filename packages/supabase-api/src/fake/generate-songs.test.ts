import { expect, test } from "vitest";
import { songRowSchema } from "../dto";
import { createFakeApi } from "./fake-api";
import { generateSongs } from "./generate-songs";

test("the same seed gives the same songs; another seed, others", () => {
  expect(generateSongs(5, 7)).toEqual(generateSongs(5, 7));
  expect(generateSongs(5, 8)).not.toEqual(generateSongs(5, 7));
});

test("1000 valid songs with unique ids and about 1.8 KB of lyrics each", () => {
  const songs = generateSongs(1000);

  expect(songs.map((song) => songRowSchema.parse(song))).toHaveLength(1000);
  expect(new Set(songs.map((song) => song.id)).size).toBe(1000);
  for (const song of songs) expect(song.lyrics.length).toBeGreaterThanOrEqual(1800);
  expect(songs.some((song) => song.language === "vi" && /đ/i.test(song.title))).toBe(true);
});

test("the fake lists generated songs after the seed songs", async () => {
  const songs = await createFakeApi({ signedInAs: "user", generatedSongs: 1000 }).listSongs();

  expect(songs).toHaveLength(9 + 1000);
  expect(songs[0]?.title).toBe("Ngã Tư Không Đèn");
});
