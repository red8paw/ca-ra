import { describe, expect, test } from "vitest";
import { retimeLine } from "./retime";
import { syncedLyricsSchema, type SyncedLyrics } from "./synced-lyrics";

// Three lines: "a b" at 1 s, "c d e" at 5 s, "f" at 10 s.
const lyrics: SyncedLyrics = {
  version: "2.0",
  words: [
    { text: "a", start: 1, end: 2, lineIndex: 0, wordIndex: 0 },
    { text: "b", start: 2, end: 3, lineIndex: 0, wordIndex: 1 },
    { text: "c", start: 5, end: 6, lineIndex: 1, wordIndex: 0 },
    { text: "d", start: 6, end: 7, lineIndex: 1, wordIndex: 1 },
    { text: "e", start: 7, end: 9, lineIndex: 1, wordIndex: 2 },
    { text: "f", start: 10, end: 11, lineIndex: 2, wordIndex: 0 },
  ],
  lines: [
    { text: "a b", start: 1, end: 3, wordStartIndex: 0, wordEndIndex: 1 },
    { text: "c d e", start: 5, end: 9, wordStartIndex: 2, wordEndIndex: 4 },
    { text: "f", start: 10, end: 11, wordStartIndex: 5, wordEndIndex: 5 },
  ],
};

const times = (result: SyncedLyrics) => result.words.map((w) => [w.start, w.end]);

describe("retimeLine", () => {
  test("each word starts at its tap and ends at the next; the last keeps its length", () => {
    const result = retimeLine(lyrics, 1, [5.5, 6.1234, 7.2]);

    expect(times(result)).toEqual([
      [1, 2],
      [2, 3],
      [5.5, 6.123],
      [6.123, 7.2],
      [7.2, 9.2],
      [10, 11],
    ]);
    expect(result.lines[1]).toMatchObject({ start: 5.5, end: 9.2 });
    expect(syncedLyricsSchema.safeParse(result).success).toBe(true);
  });

  test("the last word ends before the next line starts", () => {
    const result = retimeLine(lyrics, 1, [5, 6, 9.5]);

    expect(result.words[4]).toMatchObject({ start: 9.5, end: 10 });
    expect(result.lines[1]?.end).toBe(10);
  });

  test("other lines and the input don't change", () => {
    const before = structuredClone(lyrics);
    const result = retimeLine(lyrics, 0, [0.5, 1.5]);

    expect(lyrics).toEqual(before);
    expect(result.lines.slice(1)).toEqual(lyrics.lines.slice(1));
  });

  test.each([
    { name: "too few taps", line: 1, taps: [5, 6] },
    { name: "too many taps", line: 0, taps: [1, 2, 3] },
    { name: "taps going back", line: 1, taps: [5, 7, 6] },
    { name: "a start before the line before", line: 1, taps: [0.5, 6, 7] },
    { name: "a start after the line after", line: 1, taps: [10.5, 11, 12] },
    { name: "a line that doesn't exist", line: 3, taps: [1] },
  ])("rejects $name", ({ line, taps }) => {
    expect(() => retimeLine(lyrics, line, taps)).toThrow(RangeError);
  });
});
