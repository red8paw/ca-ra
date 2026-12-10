import { createFakeApi } from "@ca-ra/backend-api/fake";
import { fireEvent, screen } from "@testing-library/react";
import { expect, onTestFinished, test, vi } from "vitest";
import { api } from "../api/api";
import { renderWithProviders } from "../test/render";
import { SongActions } from "./song-actions";

vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "user" }) }));

const publishedSongId = async () => {
  const song = (await api.listSongs())[0];
  if (!song) throw new Error("No seed song");
  return song.id;
};

const setClipboard = (clipboard: Pick<Clipboard, "writeText"> | undefined) =>
  Object.defineProperty(navigator, "clipboard", { value: clipboard, configurable: true });

test("copy link copies the page URL and says so", async () => {
  const writeText = vi.fn(() => Promise.resolve());
  setClipboard({ writeText });
  renderWithProviders(<SongActions songId={await publishedSongId()} />);

  const button = await screen.findByRole("button", { name: "Copy link" });
  fireEvent.click(button);

  expect(await screen.findByText("Link copied")).toBeInTheDocument();
  // Green for a moment.
  expect(button).toHaveAttribute("data-status", "ok");
  expect(writeText).toHaveBeenCalledWith(window.location.href);
});

test.each([
  ["no clipboard (a non-secure page)", undefined],
  ["the browser refuses", { writeText: () => Promise.reject(new Error("denied")) }],
])("copy link says it failed: %s", async (_name, clipboard) => {
  setClipboard(clipboard);
  renderWithProviders(<SongActions songId={await publishedSongId()} />);

  const button = await screen.findByRole("button", { name: "Copy link" });
  fireEvent.click(button);

  expect(await screen.findByText("Could not copy the link")).toBeInTheDocument();
  expect(button).toHaveAttribute("data-status", "failed");
});

test("the timer of an earlier copy doesn't clear a later copy's result", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  onTestFinished(() => void vi.useRealTimers());
  setClipboard({ writeText: () => Promise.resolve() });
  renderWithProviders(<SongActions songId={await publishedSongId()} />);
  const button = await screen.findByRole("button", { name: "Copy link" });

  fireEvent.click(button);
  await vi.advanceTimersByTimeAsync(1500);
  fireEvent.click(button);
  await vi.advanceTimersByTimeAsync(1000);
  expect(button).toHaveAttribute("data-status", "ok");

  await vi.advanceTimersByTimeAsync(1000);
  await vi.waitFor(() => expect(button).not.toHaveAttribute("data-status"));
});

test("the star saves the favourite, and unstarring removes it (D53)", async () => {
  const songId = await publishedSongId();
  renderWithProviders(<SongActions songId={songId} />);
  const star = await screen.findByRole("button", { name: "Favourite" });

  fireEvent.click(star);
  await vi.waitFor(() => expect(star).toHaveAttribute("aria-pressed", "true"));
  await vi.waitFor(async () => expect(await api.listFavoriteSongIds()).toEqual([songId]));

  fireEvent.click(star);
  await vi.waitFor(() => expect(star).toHaveAttribute("aria-pressed", "false"));
  await vi.waitFor(async () => expect(await api.listFavoriteSongIds()).toEqual([]));
});

test("a failed save puts the star back and says so", async () => {
  vi.spyOn(api, "setFavorite").mockRejectedValueOnce(new Error("offline"));
  renderWithProviders(<SongActions songId={await publishedSongId()} />);
  const star = await screen.findByRole("button", { name: "Favourite" });

  fireEvent.click(star);

  expect(await screen.findByText("Could not save your favourite")).toBeInTheDocument();
  expect(star).toHaveAttribute("aria-pressed", "false");
});
