import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { api } from "../api/api";
import { renderWithProviders } from "../test/render";
import { AdminSongPage } from "./admin-song-page";

vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "admin" }) }));

// Its own fake: stopping changes the seed's running song, which other files expect to be running.
const renderRunningSong = async () => {
  const song = (await api.listAdminSongs()).find((s) => s.youtubeVideoId === "LSMDNL4n0kM");
  if (!song) throw new Error("No running seed song");
  const user = userEvent.setup();
  renderWithProviders(<AdminSongPage songId={song.id} />);
  await screen.findByText("Audio · running");
  return user;
};

test("stopping a running job fails it, and then the step can be retried", async () => {
  const user = await renderRunningSong();

  await user.click(screen.getByRole("button", { name: "Stop the job" }));

  expect(await screen.findByText("Stopped by an admin")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Stop the job" })).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Retry the Audio step" }));
  expect(
    await within(screen.getByRole("region", { name: "Jobs" })).findByText("Audio · queued"),
  ).toBeInTheDocument();
});
