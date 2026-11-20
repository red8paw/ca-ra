import type { SyncedLyrics } from "@ca-ra/lyrics-core/synced-lyrics";
import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { api } from "../../api/api";
import { renderWithProviders } from "../../test/render";
import { TimingEditor } from "./timing-editor";

vi.mock(import("../../api/api"), () => ({ api: createFakeApi({ signedInAs: "admin" }) }));
vi.mock(import("../../player/fetch-synced-lyrics"), () => ({
  fetchSyncedLyrics: async (): Promise<SyncedLyrics> => ({
    version: "2.0",
    words: [
      { text: "Hẹn", start: 10, end: 10.5, lineIndex: 0, wordIndex: 0 },
      { text: "nhau", start: 10.5, end: 11, lineIndex: 0, wordIndex: 1 },
      { text: "lúc", start: 20, end: 21, lineIndex: 1, wordIndex: 0 },
    ],
    lines: [
      { text: "Hẹn nhau", start: 10, end: 11, wordStartIndex: 0, wordEndIndex: 1 },
      { text: "lúc", start: 20, end: 21, wordStartIndex: 2, wordEndIndex: 2 },
    ],
  }),
}));

// jsdom has no audio: play and pause do nothing, and the tests set the clock by hand.
beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockReturnValue();
});

const renderReviewSong = async () => {
  const song = (await api.listAdminSongs()).find((s) => s.youtubeVideoId === "o1RG7x4-WXM");
  if (!song) throw new Error("No seed song in review");
  const user = userEvent.setup();
  const { container } = renderWithProviders(<TimingEditor song={song} />);
  await user.click(await screen.findByRole("button", { name: "Re-tap: Hẹn nhau" }));
  const audio = container.querySelector("audio");
  if (!audio) throw new Error("No audio");
  return { user, audio, song };
};

test("re-tap plays the line slowly from 2 s before, and Space taps each word on keydown", async () => {
  const { user, audio } = await renderReviewSong();

  expect(audio.currentTime).toBe(8);
  expect(audio.playbackRate).toBe(0.75);
  expect(screen.getByRole("button", { name: "Tap" })).toHaveFocus();
  expect(screen.getByText("Next word: Hẹn")).toBeInTheDocument();

  audio.currentTime = 9.6;
  await user.keyboard("[Space>]"); // keydown only: the tap must not wait for keyup
  expect(screen.getByText("Next word: nhau")).toBeInTheDocument();
  await user.keyboard("[/Space]");
  audio.currentTime = 10.3;
  await user.keyboard(" ");

  // 0.1 s reaction time × 0.75 speed: 9.6 → 9.525, 10.3 → 10.225.
  expect(screen.getByText("0:09.5")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Save timings" })).toBeInTheDocument();
  // The Tap button is gone: the focus is back on the line's Re-tap button, not on the page, where Space would
  // play the review player.
  expect(screen.getByRole("button", { name: "Re-tap: Hẹn nhau" })).toHaveFocus();
});

test("taps that would move the line before the one before are refused", async () => {
  const { user, audio } = await renderReviewSong();
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  await user.click(screen.getByRole("button", { name: "Re-tap: lúc" }));

  audio.currentTime = 5; // before "Hẹn nhau" at 10 s
  await user.keyboard(" ");

  expect(screen.getByRole("alert")).toHaveTextContent("These taps don't fit the line.");
  expect(screen.queryByRole("button", { name: "Save timings" })).not.toBeInTheDocument();
});

test("save sends the new timings, and says so", async () => {
  const save = vi.spyOn(api, "saveSyncedLyrics");
  const { user, audio, song } = await renderReviewSong();
  for (const time of [9.6, 10.3]) {
    audio.currentTime = time;
    await user.keyboard(" ");
  }

  await user.click(screen.getByRole("button", { name: "Save timings" }));

  expect(await screen.findByText("Timings saved.")).toBeInTheDocument();
  expect(save).toHaveBeenCalledWith({
    songId: song.id,
    syncedLyrics: expect.objectContaining({
      lines: [
        expect.objectContaining({ start: 9.525, end: 10.725 }),
        expect.objectContaining({ start: 20 }),
      ],
    }),
  });
});
