import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { api } from "../api/api";
import { renderRoute } from "../test/render";

vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "user" }) }));
// jsdom has no audio: a button stands in for the end of the song (the player itself: player.spec.ts).
vi.mock(import("../player/player"), () => ({
  Player: ({ onEnded }) => (
    <button type="button" onClick={onEnded}>
      End the song
    </button>
  ),
}));
vi.mock(import("../player/fetch-synced-lyrics"), () => ({
  fetchSyncedLyrics: async () => ({ version: "2.0", words: [], lines: [] }),
}));

/** A new room for each test (they share the fake), with these songs queued. */
const renderRoom = async (titles: string[] = []) => {
  const songs = await api.listSongs();
  const room = await api.createRoom();
  for (const title of titles) {
    const song = songs.find((s) => s.title === title);
    if (!song) throw new Error(`No seed song ${title}`);
    await api.addToQueue({ roomId: room.id, songId: song.id });
  }
  renderRoute(`/rooms/${room.id}`);
};

const queueTitles = async () => {
  const queue = await screen.findByRole("list", { name: "Queue" });
  return within(queue)
    .getAllByRole("listitem")
    .map((item) => item.querySelector(".font-semibold")?.textContent);
};

test("Start a room opens a new, empty room", async () => {
  const user = userEvent.setup();
  renderRoute("/");

  await user.click(await screen.findByRole("button", { name: "Start a room" }));

  expect(await screen.findByRole("heading", { name: "Karaoke room" })).toBeInTheDocument();
  expect(await screen.findByText("No songs yet. Add the first one.")).toBeInTheDocument();
  expect(screen.getByText(/everyone who opens it can add songs/)).toBeInTheDocument();
});

test("when a room can't be started, the home card says what to try", async () => {
  const user = userEvent.setup();
  vi.spyOn(api, "createRoom").mockRejectedValueOnce(new TypeError("Failed to fetch"));
  renderRoute("/");

  await user.click(await screen.findByRole("button", { name: "Start a room" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Couldn't start a roomCheck your internet connection, then try again.",
  );
  expect(screen.getByRole("heading", { name: "What do you want to sing?" })).toBeInTheDocument();
});

test("a song chosen in the search joins the queue and plays", async () => {
  const user = userEvent.setup();
  await renderRoom();

  await user.type(await screen.findByRole("combobox", { name: "Search songs" }), "perfect");
  await user.click(await screen.findByRole("option", { name: /Perfect/ }));

  expect(await screen.findByText("Added “Perfect”.")).toBeInTheDocument();
  expect(await queueTitles()).toEqual(["Perfect"]);
  expect(await screen.findByRole("heading", { level: 1, name: "Perfect" })).toBeInTheDocument();
  expect(screen.getByRole("combobox", { name: "Search songs" })).toHaveValue("");
});

test("when a song ends, the next one plays", async () => {
  const user = userEvent.setup();
  await renderRoom(["Perfect", "Ngã Tư Không Đèn"]);
  expect(await screen.findByRole("heading", { level: 1, name: "Perfect" })).toBeInTheDocument();

  await user.click(await screen.findByRole("button", { name: "End the song" }));

  expect(
    await screen.findByRole("heading", { level: 1, name: "Ngã Tư Không Đèn" }),
  ).toBeInTheDocument();
  expect(await queueTitles()).toEqual(["Ngã Tư Không Đèn"]);
});

test("the host skips the song singing now and removes one coming up", async () => {
  const user = userEvent.setup();
  await renderRoom(["Perfect", "Ngã Tư Không Đèn", "Perfect"]);
  expect(await queueTitles()).toHaveLength(3);

  await user.click(screen.getByRole("button", { name: "Skip" }));
  await vi.waitFor(async () => expect(await queueTitles()).toHaveLength(2));
  await user.click(screen.getByRole("button", { name: "Remove Perfect" }));

  await vi.waitFor(async () => expect(await queueTitles()).toEqual(["Ngã Tư Không Đèn"]));
});
