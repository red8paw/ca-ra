import { afterEach, expect, test } from "vitest";
import { loadSongView, saveSongView } from "./song-view";

afterEach(() => localStorage.clear());

test.each([
  { saved: null, expected: "grid" },
  { saved: "list", expected: "list" },
  { saved: "table", expected: "grid" },
])("saved $saved → $expected", ({ saved, expected }) => {
  if (saved !== null) localStorage.setItem("ca-ra.songView", saved);
  expect(loadSongView()).toBe(expected);
});

test("a saved view comes back", () => {
  saveSongView("list");
  expect(loadSongView()).toBe("list");
});
