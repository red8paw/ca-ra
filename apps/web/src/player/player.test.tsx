import type { SyncedLyrics } from "@ca-ra/lyrics-core/synced-lyrics";
import { render } from "@testing-library/react";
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

test("starts by itself (D58)", () => {
  const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();

  render(<Player sources={sources} lyrics={lyrics} />);

  expect(play).toHaveBeenCalledOnce();
});
