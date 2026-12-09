import { expect, test } from "vitest";
import { parseKaraokeSettings } from "./karaoke-settings";

const defaults = {
  font: "system",
  size: "m",
  align: "left",
  sungColor: "white",
  motion: "moving",
  lead: "200",
};

test.each([
  { saved: null, expected: defaults },
  { saved: "not json", expected: defaults },
  { saved: "42", expected: defaults },
  {
    saved:
      '{"font":"nunito","size":"xl","align":"center","sungColor":"teal","motion":"still","lead":"0"}',
    expected: {
      font: "nunito",
      size: "xl",
      align: "center",
      sungColor: "teal",
      motion: "still",
      lead: "0",
    },
  },
  // One bad or missing value keeps the others.
  { saved: '{"size":"huge","align":"center"}', expected: { ...defaults, align: "center" } },
])("saved $saved → $expected", ({ saved, expected }) => {
  expect(parseKaraokeSettings(saved)).toEqual(expected);
});
