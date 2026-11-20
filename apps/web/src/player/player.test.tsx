import type { SyncedLyrics } from "@ca-ra/lyrics-core/synced-lyrics";
import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { Player } from "./player";

// jsdom has no canvas: the lyrics are tested in E2E (player.spec.ts).
vi.mock(import("./lyrics/lyrics-canvas"), () => ({ LyricsCanvas: () => <canvas /> }));

const sources = {
  instrumentalUrl: "https://cdn/i.m4a",
  originalUrl: "https://cdn/o.m4a",
  syncedLyricsUrl: "https://cdn/l.json",
};
const lyrics: SyncedLyrics = { version: "2.0", lines: [], words: [] };

test.each([
  { review: false, plays: true, extras: 1 },
  { review: true, plays: false, extras: 0 },
])("review $review: starts by itself $plays (D58, D77)", ({ review, plays, extras }) => {
  const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();

  render(<Player sources={sources} lyrics={lyrics} review={review} />);

  expect(play).toHaveBeenCalledTimes(plays ? 1 : 0);
  expect(screen.getByRole("button", { name: "Original" })).toBeInTheDocument();
  expect(screen.queryAllByRole("button", { name: "Key up" })).toHaveLength(extras);
  expect(screen.queryAllByRole("button", { name: "Lyrics settings" })).toHaveLength(extras);
  play.mockRestore();
});
