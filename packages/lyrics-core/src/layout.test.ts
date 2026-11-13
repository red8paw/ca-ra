import { expect, test } from "vitest";
import { layoutLine } from "./layout";

// 10 px per character, so widths are easy to read. A space is 10 px.
const measure = (text: string) => text.length * 10;

test("a line that fits stays on one row, centered", () => {
  // "ab cd" = 20 + 10 + 20 = 50 px in a 100 px box → starts at 25.
  expect(layoutLine(["ab", "cd"], 100, measure)).toEqual({
    rows: 1,
    words: [
      { row: 0, x: 25, width: 20 },
      { row: 0, x: 55, width: 20 },
    ],
  });
});

test("a long line wraps at word boundaries; each row is centered", () => {
  // Max 60 px: "aaa bb" = 60 fits, "cccc" goes to row 1.
  expect(layoutLine(["aaa", "bb", "cccc"], 60, measure)).toEqual({
    rows: 2,
    words: [
      { row: 0, x: 0, width: 30 },
      { row: 0, x: 40, width: 20 },
      { row: 1, x: 10, width: 40 },
    ],
  });
});

test("a word wider than the box gets its own row and overflows", () => {
  expect(layoutLine(["a", "abcdefgh", "b"], 50, measure)).toEqual({
    rows: 3,
    words: [
      { row: 0, x: 20, width: 10 },
      { row: 1, x: -15, width: 80 },
      { row: 2, x: 20, width: 10 },
    ],
  });
});

test("an empty line has no rows", () => {
  expect(layoutLine([], 100, measure)).toEqual({ rows: 0, words: [] });
});
