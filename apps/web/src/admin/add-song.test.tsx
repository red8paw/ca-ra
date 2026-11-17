import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { api } from "../api/api";
import { renderWithProviders } from "../test/render";
import { AddSong } from "./add-song";

vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "admin" }) }));

// YouTube's oEmbed (D59): one video is there; any other was deleted.
beforeEach(() => {
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    if (typeof input === "string" && input.includes("dQw4w9WgXcQ")) {
      return Response.json({
        title: "Rick Astley - Never Gonna Give You Up (Official Music Video)",
        author_name: "Rick Astley",
      });
    }
    return new Response("Not Found", { status: 404 });
  });
});

const findVideo = async (link: string) => {
  const user = userEvent.setup();
  const { router } = renderWithProviders(<AddSong />);
  await user.type(await screen.findByLabelText("YouTube link"), link);
  await user.click(screen.getByRole("button", { name: "Find video" }));
  return { user, router };
};

test("a pasted link fills the form from YouTube; Approve creates the song and opens its page", async () => {
  const { user, router } = await findVideo("https://youtu.be/dQw4w9WgXcQ");

  expect(await screen.findByLabelText("Title")).toHaveValue("Never Gonna Give You Up");
  expect(screen.getByLabelText("Artist")).toHaveValue("Rick Astley");
  expect(screen.getByLabelText("Language")).toHaveDisplayValue("English");
  await user.click(screen.getByRole("button", { name: "Approve" }));

  await vi.waitFor(() => expect(router.state.location.pathname).toMatch(/^\/admin\/songs\//));
  const song = (await api.listAdminSongs()).find((s) => s.youtubeVideoId === "dQw4w9WgXcQ");
  expect(song).toMatchObject({ title: "Never Gonna Give You Up", stage: "audio" });
  expect(router.state.location.pathname).toBe(`/admin/songs/${song?.id}`);
});

test("a video the admin already requested is approved; one that has a song says so", async () => {
  // The admin's own request makes requestSong fail with a conflict. LSMDNL4n0kM already has a song.
  await api.requestSong("PeQqjlu1zp8");
  const { user } = await findVideo("PeQqjlu1zp8");
  expect(await screen.findByText("Not available on YouTube")).toBeInTheDocument();
  await user.type(screen.getByLabelText("Title"), "Hẹn Một Mai");
  await user.type(screen.getByLabelText("Artist"), "Bùi Anh Tuấn");
  await user.click(screen.getByRole("button", { name: "Approve" }));
  await vi.waitFor(async () =>
    expect((await api.listAdminSongs()).map((s) => s.youtubeVideoId)).toContain("PeQqjlu1zp8"),
  );

  await user.clear(screen.getByLabelText("YouTube link"));
  await user.type(screen.getByLabelText("YouTube link"), "LSMDNL4n0kM");
  await user.click(screen.getByRole("button", { name: "Find video" }));
  await user.type(await screen.findByLabelText("Title"), "Again");
  await user.type(screen.getByLabelText("Artist"), "Again");
  await user.click(screen.getByRole("button", { name: "Approve" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("This video already has a song.");
});

test("a link that isn't a YouTube video shows an error and no form", async () => {
  await findVideo("https://example.com/watch?v=dQw4w9WgXcQ");

  expect(screen.getByRole("alert")).toHaveTextContent("Paste a YouTube video link.");
  expect(screen.queryByLabelText("Title")).not.toBeInTheDocument();
});
