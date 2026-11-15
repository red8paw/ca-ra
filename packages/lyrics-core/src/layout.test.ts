import { expect, test } from "vitest";
import { layoutLine } from "./layout";

// 10 px per character, so widths are easy to read. A space is 10 px.
const measure = (text: string) => text.length * 10;

test("a line that fits stays on one row, from the left", () => {
  expect(layoutLine(["ab", "cd"], 100, measure)).toEqual({
    rows: 1,
    words: [
      { row: 0, x: 0, width: 20 },
      { row: 0, x: 30, width: 20 },
    ],
  });
});

test("a long line wraps at word boundaries; each row starts at the left", () => {
  // Max 60 px: "aaa bb" = 60 fits, "cccc" goes to row 1.
  expect(layoutLine(["aaa", "bb", "cccc"], 60, measure)).toEqual({
    rows: 2,
    words: [
      { row: 0, x: 0, width: 30 },
      { row: 0, x: 40, width: 20 },
      { row: 1, x: 0, width: 40 },
    ],
  });
});

test("a word wider than the box gets its own row and overflows", () => {
  expect(layoutLine(["a", "abcdefgh", "b"], 50, measure)).toEqual({
    rows: 3,
    words: [
      { row: 0, x: 0, width: 10 },
      { row: 1, x: 0, width: 80 },
      { row: 2, x: 0, width: 10 },
    ],
  });
});

test("an empty line has no rows", () => {
  expect(layoutLine([], 100, measure)).toEqual({ rows: 0, words: [] });
});

test("centred: each row is centred in the box", () => {
  // Row 0 "aaa bb" is 60 px in 100: starts at 20. Row 1 "cccc" is 40 px: starts at 30.
  expect(layoutLine(["aaa", "bb", "cccc"], 100, measure, "center").words).toEqual([
    { row: 0, x: 20, width: 30 },
    { row: 0, x: 60, width: 20 },
    { row: 1, x: 30, width: 40 },
  ]);
});
