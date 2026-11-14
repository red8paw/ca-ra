import { describe, expect, test } from "vitest";
import { currentLineIndex, lyricItems, wordProgress } from "./timeline";

describe("wordProgress", () => {
  const word = { start: 10, end: 12 };

  test.each([
    { time: 9, expected: 0 },
    { time: 10, expected: 0 },
    { time: 11, expected: 0.5 },
    { time: 12, expected: 1 },
    { time: 13, expected: 1 },
  ])("a 2 s word at $time s → $expected", ({ time, expected }) => {
    expect(wordProgress(word, time)).toBe(expected);
  });

  // D41: start >= end gets a 0.1 s wipe from its start.
  test.each([
    { start: 10, end: 10, time: 9.99, expected: 0 },
    { start: 10, end: 10, time: 10, expected: 0 },
    { start: 10, end: 10, time: 10.05, expected: 0.5 },
    { start: 10, end: 10, time: 10.1, expected: 1 },
    { start: 10, end: 10, time: 11, expected: 1 },
    { start: 10, end: 9.5, time: 10.05, expected: 0.5 },
  ])(
    "a zero-length word ($start–$end) at $time s → $expected",
    ({ start, end, time, expected }) => {
      expect(wordProgress({ start, end }, time)).toBeCloseTo(expected);
    },
  );
});

describe("currentLineIndex", () => {
  const lines = [{ start: 5 }, { start: 10 }, { start: 20 }];

  test.each([
    { time: 0, expected: -1 },
    { time: 5, expected: 0 },
    { time: 9.99, expected: 0 },
    { time: 10, expected: 1 },
    { time: 19, expected: 1 },
    { time: 20, expected: 2 },
    { time: 999, expected: 2 },
  ])("at $time s → line $expected", ({ time, expected }) => {
    expect(currentLineIndex(lines, time)).toBe(expected);
  });

  test("no lines → -1", () => {
    expect(currentLineIndex([], 10)).toBe(-1);
  });
});

describe("lyricItems", () => {
  const line = (start: number, end: number) => ({ start, end });

  test.each([
    ["no pause", [line(1, 3), line(3.5, 5)], ["line 0", "line 1"]],
    ["an intro of 4 s", [line(4, 6)], ["countdown 0–4", "line 0"]],
    ["a pause of 4 s", [line(1, 3), line(7, 8)], ["line 0", "countdown 3–7", "line 1"]],
    ["a pause just under 4 s", [line(1, 3), line(6.9, 8)], ["line 0", "line 1"]],
  ])("%s", (_name, lines, expected) => {
    expect(
      lyricItems(lines).map((item) =>
        item.kind === "line" ? `line ${item.line}` : `countdown ${item.start}–${item.end}`,
      ),
    ).toEqual(expected);
  });
});
