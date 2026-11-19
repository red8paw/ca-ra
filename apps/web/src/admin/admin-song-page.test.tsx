import { ApiError } from "@ca-ra/supabase-api";
import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, onTestFinished, test, vi } from "vitest";
import { api } from "../api/api";
import { renderWithProviders } from "../test/render";
import { AdminSongPage } from "./admin-song-page";

vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "admin" }) }));
// jsdom has no ResizeObserver or audio: the player itself is tested in E2E (player.spec.ts).
vi.mock(import("../player/player"), () => ({ Player: () => <p>Player</p> }));
vi.mock(import("../player/fetch-synced-lyrics"), () => ({
  fetchSyncedLyrics: async () => ({ version: "2.0", words: [], lines: [] }),
}));

// Seed songs by YouTube id: a test may change a title, never the id. Tests share the fake.
const seed = {
  published: "gq5rusq-u2s",
  review: "o1RG7x4-WXM",
  alignmentFailed: "lpXf305Qd_8",
  lyricsFailed: "nHxXzMDmSEQ",
  audioRunning: "LSMDNL4n0kM",
};

const adminSong = async (youtubeVideoId: string) => {
  const song = (await api.listAdminSongs()).find((s) => s.youtubeVideoId === youtubeVideoId);
  if (!song) throw new Error(`No seed song ${youtubeVideoId}`);
  return song;
};

const renderSong = async (youtubeVideoId: string) => {
  const song = await adminSong(youtubeVideoId);
  const user = userEvent.setup();
  renderWithProviders(<AdminSongPage songId={song.id} />);
  await screen.findByRole("heading", { level: 1 });
  return user;
};

test("shows the song's stage and every job, newest first, with its error", async () => {
  await renderSong(seed.lyricsFailed);

  expect(screen.getByText("Cá Hồi Hoang")).toBeInTheDocument();
  // The header's badge (D77): the stage and its job's status.
  expect(screen.getByText("Lyrics · failed", { selector: "span" })).toBeInTheDocument();
  const jobs = await screen.findAllByRole("listitem");
  expect(jobs.map((job) => job.textContent)).toEqual([
    "Lyrics · failedNo lyrics found on LRCLIB for 'Cá Hồi Hoang — Beertalks'",
    "Audio · succeeded",
  ]);
});

test("retry queues the failed step again, and then can't be clicked twice", async () => {
  const user = await renderSong(seed.alignmentFailed);

  await user.click(screen.getByRole("button", { name: "Retry the Alignment step" }));

  expect(
    await within(screen.getByRole("region", { name: "Jobs" })).findByText("Alignment · queued"),
  ).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Retry/ })).not.toBeInTheDocument();
});

test("a step with no job can be retried: the worker stopped between two steps", async () => {
  const songs = await api.listAdminSongs();
  vi.spyOn(api, "listAdminSongs").mockResolvedValue(
    songs.map((s) => (s.youtubeVideoId === seed.lyricsFailed ? { ...s, currentJob: null } : s)),
  );
  await renderSong(seed.lyricsFailed);

  expect(screen.getByRole("button", { name: "Retry the Lyrics step" })).toBeInTheDocument();
});

test("a running job can't be retried", async () => {
  await renderSong(seed.audioRunning);

  expect(await screen.findByText("Audio · running")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Retry/ })).not.toBeInTheDocument();
});

test("a retry that meets an active job says to wait", async () => {
  vi.spyOn(api, "retryStep").mockRejectedValue(new ApiError("conflict"));
  const user = await renderSong(seed.lyricsFailed);

  await user.click(screen.getByRole("button", { name: "Retry the Lyrics step" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "A job is already queued or running. Wait for it to finish.",
  );
});

test("editing the song info saves it, and says so in a live region", async () => {
  const user = await renderSong(seed.review);
  // Already in the page before the save: screen readers skip a live region added with its text.
  const [status] = screen.getAllByRole("status");

  await user.clear(screen.getByRole("textbox", { name: "Title" }));
  await user.type(screen.getByRole("textbox", { name: "Title" }), "Chuyện Dở Dang (Live)");
  await user.click(screen.getByRole("button", { name: "Save" }));

  await expect.poll(() => status?.textContent).toBe("Saved.");
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Chuyện Dở Dang (Live)");
});

test("an unknown song says it does not exist", async () => {
  renderWithProviders(<AdminSongPage songId="00000000-0000-4000-8000-000000000000" />);

  expect(await screen.findByRole("alert")).toHaveTextContent("This song does not exist.");
});

test("new lyrics for a song in review: saved, and alignment is queued again", async () => {
  const user = await renderSong(seed.review);
  const lyrics = await screen.findByRole("textbox", { name: "Lyrics" });
  const [, status] = screen.getAllByRole("status");

  await user.clear(lyrics);
  await user.type(lyrics, "Câu chuyện mới");
  await user.click(screen.getByRole("button", { name: "Save lyrics" }));

  await expect.poll(() => status?.textContent).toBe("Lyrics saved.");
  expect(
    await within(screen.getByRole("region", { name: "Jobs" })).findByText("Alignment · queued"),
  ).toBeInTheDocument();
  expect(await api.getSongLyrics((await adminSong(seed.review)).id)).toBe("Câu chuyện mới");
});

test("while a job is active, lyrics the worker finds show up without a reload", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  await renderSong(seed.audioRunning);
  const lyrics = await screen.findByRole("textbox", { name: "Lyrics" });
  expect(lyrics).toHaveValue("");

  vi.spyOn(api, "getSongLyrics").mockResolvedValue("Lời bài hát tìm thấy");
  await vi.advanceTimersByTimeAsync(5000);

  expect(lyrics).toHaveValue("Lời bài hát tìm thấy");
});

test("blank lyrics are refused, and the typed text stays", async () => {
  const user = await renderSong(seed.alignmentFailed);
  const lyrics = await screen.findByRole("textbox", { name: "Lyrics" });

  await user.clear(lyrics);
  await user.type(lyrics, "   ");
  await user.click(screen.getByRole("button", { name: "Save lyrics" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Lyrics can't be empty.");
  expect(lyrics).toHaveValue("   ");
});

test("lyrics saved while a job is active: says to wait, and the typed text stays", async () => {
  vi.spyOn(api, "saveLyrics").mockRejectedValue(new ApiError("conflict"));
  const user = await renderSong(seed.lyricsFailed);
  const lyrics = await screen.findByRole("textbox", { name: "Lyrics" });

  await user.type(lyrics, "Một hai ba");
  await user.click(screen.getByRole("button", { name: "Save lyrics" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Wait for it to finish.");
  expect(lyrics).toHaveValue("Một hai ba");
});

test("a published song's lyrics are locked; unpublish and publish again", async () => {
  const user = await renderSong(seed.published);

  expect(await screen.findByRole("textbox", { name: "Lyrics" })).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Unpublish" }));
  expect(await screen.findByRole("textbox", { name: "Lyrics" })).toBeEnabled();
  expect((await adminSong(seed.published)).stage).toBe("review");

  await user.click(screen.getByRole("button", { name: "Publish" }));
  expect(await screen.findByRole("button", { name: "Unpublish" })).toBeInTheDocument();
  expect((await adminSong(seed.published)).stage).toBe("published");
});

test("songs at a pipeline step can't be published", async () => {
  await renderSong(seed.audioRunning);

  expect(screen.queryByRole("button", { name: /Publish/ })).not.toBeInTheDocument();
});

test("a song in review or published plays on its page", async () => {
  await renderSong(seed.published);

  expect(await screen.findByText("Player")).toBeInTheDocument();
});

test("a song at a pipeline step has no player: it doesn't ask for files that aren't ready", async () => {
  const getPlaybackSources = vi.spyOn(api, "getPlaybackSources");
  await renderSong(seed.audioRunning);

  expect(getPlaybackSources).not.toHaveBeenCalled();
});
