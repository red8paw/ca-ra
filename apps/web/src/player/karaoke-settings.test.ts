import { expect, test } from "vitest";
import { parseKaraokeSettings } from "./karaoke-settings";

const defaults = { font: "system", size: "m", align: "left", sungColor: "white", motion: "moving" };

test.each([
  { saved: null, expected: defaults },
  { saved: "not json", expected: defaults },
  { saved: "42", expected: defaults },
  {
    saved: '{"font":"nunito","size":"xl","align":"center","sungColor":"teal","motion":"still"}',
    expected: { font: "nunito", size: "xl", align: "center", sungColor: "teal", motion: "still" },
  },
  // One bad or missing value keeps the others.
  { saved: '{"size":"huge","align":"center"}', expected: { ...defaults, align: "center" } },
  // D70: Cream became Teal; a saved Cream is white.
  { saved: '{"sungColor":"cream"}', expected: defaults },
  // D72: Calm is gone; a saved Calm moves.
  { saved: '{"motion":"calm"}', expected: defaults },
])("saved $saved → $expected", ({ saved, expected }) => {
  expect(parseKaraokeSettings(saved)).toEqual(expected);
});
