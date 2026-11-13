import { describe, expect, test } from "vitest";
import { currentLineIndex, wordProgress } from "./timeline";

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
