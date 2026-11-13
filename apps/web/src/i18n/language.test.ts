import { expect, test } from "vitest";
import { pickLanguage } from "./language";

test.each([
  { saved: null, browser: ["vi-VN", "en"], expected: "vi" },
  { saved: null, browser: ["en-US", "vi"], expected: "en" },
  { saved: null, browser: ["fr-FR", "vi"], expected: "vi" },
  { saved: null, browser: ["fr-FR"], expected: "en" },
  { saved: null, browser: [], expected: "en" },
  { saved: "vi", browser: ["en-US"], expected: "vi" },
  { saved: "de", browser: ["vi"], expected: "vi" },
  { saved: null, browser: ["VI"], expected: "vi" },
])("saved $saved, browser $browser → $expected", ({ saved, browser, expected }) => {
  expect(pickLanguage(saved, browser)).toBe(expected);
});
