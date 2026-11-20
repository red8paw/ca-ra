import { ApiError, type PipelineStep } from "@ca-ra/supabase-api";
import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { api } from "../../api/api";
import { renderWithProviders } from "../../test/render";
import { AdminSongPage } from "./admin-song-page";

vi.mock(import("../../api/api"), () => ({ api: createFakeApi({ signedInAs: "admin" }) }));

// Its own fake: each test queues a job behind the page's back, as a second tab would.
const renderWithJobQueuedElsewhere = async (youtubeVideoId: string, step: PipelineStep) => {
  const song = (await api.listAdminSongs()).find((s) => s.youtubeVideoId === youtubeVideoId);
  if (!song) throw new Error(`No seed song ${youtubeVideoId}`);
  const user = userEvent.setup();
  renderWithProviders(<AdminSongPage songId={song.id} />);
  await screen.findByRole("textbox", { name: "Lyrics" });
  await api.retryStep({ songId: song.id, step });
  return user;
};

test("a retry that meets a job queued elsewhere says to wait and shows that job", async () => {
  const user = await renderWithJobQueuedElsewhere("lpXf305Qd_8", "alignment");

  await user.click(screen.getByRole("button", { name: "Retry the Alignment step" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "A job is already queued or running. Wait for it to finish.",
  );
  expect(
    await within(screen.getByRole("region", { name: "Jobs" })).findByText("Alignment · queued"),
  ).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Retry/ })).not.toBeInTheDocument();
});

test("lyrics saved while a job is queued elsewhere: shows that job, and the typed text stays", async () => {
  const user = await renderWithJobQueuedElsewhere("nHxXzMDmSEQ", "lyrics");
  const lyrics = screen.getByRole("textbox", { name: "Lyrics" });

  await user.type(lyrics, "Một hai ba");
  await user.click(screen.getByRole("button", { name: "Save lyrics" }));

  expect(
    await within(screen.getByRole("region", { name: "Jobs" })).findByText("Lyrics · queued"),
  ).toBeInTheDocument();
  expect(screen.getByRole("alert")).toHaveTextContent("Wait for it to finish.");
  expect(lyrics).toHaveValue("Một hai ba");
});

test("a job that finished before the stop says so", async () => {
  vi.spyOn(api, "stopJob").mockRejectedValueOnce(new ApiError("conflict"));
  const song = (await api.listAdminSongs()).find((s) => s.youtubeVideoId === "LSMDNL4n0kM");
  if (!song) throw new Error("No running seed song");
  const user = userEvent.setup();
  renderWithProviders(<AdminSongPage songId={song.id} />);

  await user.click(await screen.findByRole("button", { name: "Stop the job" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("The job has already finished.");
});
