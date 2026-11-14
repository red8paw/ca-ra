import { ApiError } from "@ca-ra/supabase-api";
import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { api } from "../api/api";
import { renderWithProviders } from "../test/render";
import { AdminSongPage } from "./admin-song-page";

vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "admin" }) }));

// Seed songs by YouTube id: a test may change a title, never the id. Tests share the fake.
const seed = {
  review: "o1RG7x4-WXM",
  alignmentFailed: "lpXf305Qd_8",
  lyricsFailed: "nHxXzMDmSEQ",
  audioRunning: "LSMDNL4n0kM",
};

const renderSong = async (youtubeVideoId: string) => {
  const song = (await api.listAdminSongs()).find((s) => s.youtubeVideoId === youtubeVideoId);
  if (!song) throw new Error(`No seed song ${youtubeVideoId}`);
  const user = userEvent.setup();
  renderWithProviders(<AdminSongPage songId={song.id} />);
  await screen.findByRole("heading", { level: 1 });
  return user;
};

test("shows the song's stage and every job, newest first, with its error", async () => {
  await renderSong(seed.lyricsFailed);

  expect(screen.getByText("Cá Hồi Hoang · Lyrics")).toBeInTheDocument();
  const jobs = await screen.findAllByRole("listitem");
  expect(jobs.map((job) => job.textContent)).toEqual([
    "Lyrics · failedNo lyrics found on LRCLIB for 'Cá Hồi Hoang — Beertalks'",
    "Audio · succeeded",
  ]);
});

test("retry queues the failed step again, and then can't be clicked twice", async () => {
  const user = await renderSong(seed.alignmentFailed);

  await user.click(screen.getByRole("button", { name: "Retry the Alignment step" }));

  expect(await screen.findByText("Alignment · queued")).toBeInTheDocument();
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

test("editing the song info saves it", async () => {
  const user = await renderSong(seed.review);

  await user.clear(screen.getByLabelText("Title"));
  await user.type(screen.getByLabelText("Title"), "Chuyện Dở Dang (Live)");
  await user.click(screen.getByRole("button", { name: "Save" }));

  expect(await screen.findByRole("status")).toHaveTextContent("Saved.");
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Chuyện Dở Dang (Live)");
});

test("an unknown song says it does not exist", async () => {
  renderWithProviders(<AdminSongPage songId="00000000-0000-4000-8000-000000000000" />);

  expect(await screen.findByRole("alert")).toHaveTextContent("This song does not exist.");
});
