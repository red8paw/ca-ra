import { expect, test } from "vitest";
import { parseKaraokeSettings } from "./karaoke-settings";

const defaults = { size: "m", align: "left", sungColor: "white", motion: "moving" };

test.each([
  { saved: null, expected: defaults },
  { saved: "not json", expected: defaults },
  { saved: "42", expected: defaults },
  {
    saved: '{"size":"xl","align":"center","sungColor":"cream","motion":"still"}',
    expected: { size: "xl", align: "center", sungColor: "cream", motion: "still" },
  },
  // One bad or missing value keeps the others.
  { saved: '{"size":"huge","align":"center"}', expected: { ...defaults, align: "center" } },
])("saved $saved → $expected", ({ saved, expected }) => {
  expect(parseKaraokeSettings(saved)).toEqual(expected);
});
