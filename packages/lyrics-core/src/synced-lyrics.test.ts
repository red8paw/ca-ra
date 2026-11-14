import { expect, test } from "vitest";
import { syncedLyricsSchema } from "./synced-lyrics";

const word = (text: string, start: number, end: number, lineIndex: number, wordIndex: number) => ({
  text,
  start,
  end,
  lineIndex,
  wordIndex,
});

const valid = {
  version: "2.0",
  metadata: { songId: "x", title: "T", artist: "A", language: "vi", duration: 30 },
  words: [word("Hẹn", 1, 1.5, 0, 0), word("nhau", 1.5, 2, 0, 1), word("lúc", 3, 3.5, 1, 0)],
  lines: [
    { text: "Hẹn nhau", start: 1, end: 2, wordStartIndex: 0, wordEndIndex: 1 },
    { text: "lúc", start: 3, end: 3.5, wordStartIndex: 2, wordEndIndex: 2 },
  ],
  breaks: [{ start: 0, end: 1 }],
};

test("parses a valid file", () => {
  const lyrics = syncedLyricsSchema.parse(valid);

  expect(lyrics.lines).toHaveLength(2);
  expect(lyrics.words[1]?.text).toBe("nhau");
});

test.each([
  { name: "another version", data: { ...valid, version: "1.0" } },
  { name: "a negative time", data: { ...valid, words: [word("x", -1, 1, 0, 0)], lines: [] } },
  {
    name: "a line whose words are outside `words`",
    data: {
      ...valid,
      lines: [{ text: "x", start: 1, end: 2, wordStartIndex: 0, wordEndIndex: 3 }],
    },
  },
  {
    name: "a line whose word range is reversed",
    data: {
      ...valid,
      lines: [{ text: "x", start: 1, end: 2, wordStartIndex: 1, wordEndIndex: 0 }],
    },
  },
  { name: "lines not sorted by start", data: { ...valid, lines: [...valid.lines].reverse() } },
])("rejects $name", ({ data }) => {
  expect(syncedLyricsSchema.safeParse(data).success).toBe(false);
});

test("keeps the fields it doesn't check, so a saved edit loses nothing (D51)", () => {
  const file = { version: "2.0", words: [], lines: [], metadata: { title: "t" }, breaks: [] };

  expect(syncedLyricsSchema.parse(file)).toEqual(file);
});
