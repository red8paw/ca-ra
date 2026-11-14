import { ApiError } from "@ca-ra/supabase-api";
import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { api } from "../api/api";
import { renderWithProviders } from "../test/render";
import { AdminGate, AdminLink } from "./admin-gate";
import { RequestList } from "./request-list";

vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "admin" }) }));

const App = () => (
  <>
    <AdminLink />
    <AdminGate>
      <RequestList />
    </AdminGate>
  </>
);

const openForm = async (youtubeVideoId: string) => {
  const user = userEvent.setup();
  const { router } = renderWithProviders(<App />);
  await user.click(await screen.findByRole("button", { name: `Approve ${youtubeVideoId}` }));
  return { user, router };
};

test("the admin sees the Admin link and open requests grouped by video, not videos with a song", async () => {
  renderWithProviders(<App />);

  expect(await screen.findByRole("link", { name: "YouTube video HrkPWpB4JFg" })).toHaveAttribute(
    "href",
    "https://www.youtube.com/watch?v=HrkPWpB4JFg",
  );
  expect(screen.getByText(/^2 requests/)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Admin" })).toBeInTheDocument();
  expect(screen.queryByText(/LSMDNL4n0kM/)).not.toBeInTheDocument();
});

test("approving creates the song at the audio step and opens its page", async () => {
  const { user, router } = await openForm("PeQqjlu1zp8");

  await user.type(screen.getByLabelText("Title"), " Hẹn Một Mai ");
  await user.type(screen.getByLabelText("Artist"), "Bùi Anh Tuấn");
  await user.selectOptions(screen.getByLabelText("Language"), "Vietnamese");
  await user.click(screen.getByRole("button", { name: "Create song" }));

  await vi.waitFor(() => expect(screen.queryByText(/PeQqjlu1zp8/)).not.toBeInTheDocument());
  const song = (await api.listAdminSongs()).find((s) => s.youtubeVideoId === "PeQqjlu1zp8");
  expect(song).toMatchObject({ title: "Hẹn Một Mai", language: "vi", stage: "audio" });
  expect(router.state.location.pathname).toBe(`/admin/songs/${song?.id}`);
});

test("a blank title is not sent", async () => {
  const approve = vi.spyOn(api, "approveRequest");
  const { user } = await openForm("HrkPWpB4JFg");

  await user.type(screen.getByLabelText("Title"), "   ");
  await user.type(screen.getByLabelText("Artist"), "Someone");
  await user.click(screen.getByRole("button", { name: "Create song" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Title and artist can't be empty.");
  expect(approve).not.toHaveBeenCalled();
});

test("a video that already has a song says so", async () => {
  vi.spyOn(api, "approveRequest").mockRejectedValue(new ApiError("conflict"));
  const { user } = await openForm("HrkPWpB4JFg");

  await user.type(screen.getByLabelText("Title"), "Title");
  await user.type(screen.getByLabelText("Artist"), "Artist");
  await user.click(screen.getByRole("button", { name: "Create song" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("This video already has a song.");
});
