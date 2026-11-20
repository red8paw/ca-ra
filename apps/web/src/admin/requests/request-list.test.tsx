import { ApiError } from "@ca-ra/supabase-api";
import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { api } from "../../api/api";
import { renderWithProviders } from "../../test/render";
import { AdminGate, AdminLink } from "../admin-gate";
import { RequestList } from "./request-list";

vi.mock(import("../../api/api"), () => ({ api: createFakeApi({ signedInAs: "admin" }) }));

// YouTube's oEmbed (D35), as it answers for the fake's two requested videos: one is there, one was deleted.
beforeEach(() => {
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    if (typeof input === "string" && input.includes("HrkPWpB4JFg")) {
      return Response.json({ title: "Thành Luke - Hey Saigon", author_name: "Thành Luke" });
    }
    return new Response("Not Found", { status: 404 });
  });
});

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
  // The form waits for YouTube's answer.
  await screen.findByRole("textbox", { name: "Title" });
  return { user, router };
};

test("the admin sees the Admin link and open requests grouped by video, not videos with a song", async () => {
  renderWithProviders(<App />);

  expect(await screen.findByRole("link", { name: "Thành Luke - Hey Saigon" })).toHaveAttribute(
    "href",
    "https://www.youtube.com/watch?v=HrkPWpB4JFg",
  );
  expect(screen.getByText(/^Thành Luke · 2 requests/)).toBeInTheDocument();
  const deleted = screen.getByRole("button", { name: "Approve PeQqjlu1zp8" }).closest("li");
  await vi.waitFor(() =>
    expect(deleted).toHaveTextContent(/Not available on YouTube · 1 request\b/),
  );
  expect(screen.getByRole("link", { name: "Admin dashboard" })).toBeInTheDocument();
  expect(screen.queryByText(/LSMDNL4n0kM/)).not.toBeInTheDocument();
});

test("when YouTube can't be reached, a request shows its video id", async () => {
  vi.mocked(fetch).mockRejectedValue(new TypeError("Failed to fetch"));
  renderWithProviders(<App />);

  expect(
    await screen.findByRole("link", { name: "YouTube video HrkPWpB4JFg" }),
  ).toBeInTheDocument();
  expect(screen.getByText(/^2 requests/)).toBeInTheDocument();
});

test("approving creates the song at the audio step and opens its page", async () => {
  const { user, router } = await openForm("PeQqjlu1zp8");

  await user.type(screen.getByRole("textbox", { name: "Title" }), " Hẹn Một Mai ");
  await user.type(screen.getByRole("textbox", { name: "Artist" }), "Bùi Anh Tuấn");
  await user.selectOptions(screen.getByLabelText("Language"), "Vietnamese");
  await user.click(screen.getByRole("button", { name: "Create song" }));

  await vi.waitFor(() => expect(screen.queryByText(/PeQqjlu1zp8/)).not.toBeInTheDocument());
  const song = (await api.listAdminSongs()).find((s) => s.youtubeVideoId === "PeQqjlu1zp8");
  expect(song).toMatchObject({ title: "Hẹn Một Mai", language: "vi", stage: "audio" });
  expect(router.state.location.pathname).toBe(`/admin/songs/${song?.id}`);
});

test("the form starts with a guess from the YouTube title, for the admin to check", async () => {
  await openForm("HrkPWpB4JFg");

  expect(screen.getByRole("textbox", { name: "Title" })).toHaveValue("Hey Saigon");
  expect(screen.getByRole("textbox", { name: "Artist" })).toHaveValue("Thành Luke");
  expect(screen.getByLabelText("Language")).toHaveValue("en");
});

test("a blank title is not sent", async () => {
  const approve = vi.spyOn(api, "approveRequest");
  const { user } = await openForm("HrkPWpB4JFg");

  await user.clear(screen.getByRole("textbox", { name: "Title" }));
  await user.type(screen.getByRole("textbox", { name: "Title" }), "   ");
  await user.type(screen.getByRole("textbox", { name: "Artist" }), "Someone");
  await user.click(screen.getByRole("button", { name: "Create song" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Title and artist can't be empty.");
  expect(approve).not.toHaveBeenCalled();
});

test("a video that already has a song says so", async () => {
  vi.spyOn(api, "approveRequest").mockRejectedValue(new ApiError("conflict"));
  const { user } = await openForm("HrkPWpB4JFg");

  await user.type(screen.getByRole("textbox", { name: "Title" }), "Title");
  await user.type(screen.getByRole("textbox", { name: "Artist" }), "Artist");
  await user.click(screen.getByRole("button", { name: "Create song" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("This video already has a song.");
});
