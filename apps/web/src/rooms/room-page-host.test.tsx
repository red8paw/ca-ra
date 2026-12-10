import { createFakeApi } from "@ca-ra/backend-api/fake";
import { screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, onTestFinished, test, vi } from "vitest";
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
  await renderRoute(`/rooms/${room.id}`);
};

const singingNow = () => screen.findByRole("region", { name: "Singing now" });
const upNextTitles = async () => {
  const upNext = await screen.findByRole("list", { name: "Up next" });
  return within(upNext)
    .queryAllByRole("listitem")
    .map((item) => item.querySelector(".font-bold")?.textContent);
};

test("Start a room opens a new, empty room", async () => {
  const user = userEvent.setup();
  await renderRoute("/");

  await user.click(await screen.findByRole("button", { name: "Start a room" }));

  expect(await screen.findByRole("heading", { name: "Karaoke room" })).toBeInTheDocument();
  expect(await screen.findByText("No songs yet. Add the first one.")).toBeInTheDocument();
  expect(screen.getByText(/friends can add songs too/)).toBeInTheDocument();
});

test("while the room loads, the host sees no guest hint", async () => {
  const room = await api.createRoom();
  const joined = Promise.withResolvers<typeof room>();
  vi.spyOn(api, "joinRoom").mockReturnValueOnce(joined.promise);
  await renderRoute(`/rooms/${room.id}`);
  await screen.findByRole("heading", { name: "Karaoke room" });

  expect(screen.queryByText(/plays on the host’s screen/)).not.toBeInTheDocument();
  joined.resolve(room);
  expect(await screen.findByText(/friends can add songs too/)).toBeInTheDocument();
});

test("when a room can't be started, the home card says what to try", async () => {
  const user = userEvent.setup();
  vi.spyOn(api, "createRoom").mockRejectedValueOnce(new TypeError("Failed to fetch"));
  await renderRoute("/");

  await user.click(await screen.findByRole("button", { name: "Start a room" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Couldn't start a roomCheck your internet connection, then try again.",
  );
  expect(screen.getByRole("heading", { name: "What do you want to sing?" })).toBeInTheDocument();
});

test.each([
  ["joinRoom", "Could not open this room."],
  ["listQueue", "Could not load the queue."],
] as const)("when %s fails, the room says so", async (method, message) => {
  vi.spyOn(api, method).mockRejectedValue(new TypeError("Failed to fetch"));
  await renderRoom();

  expect(await screen.findByRole("alert")).toHaveTextContent(message);
});

test("a song chosen in the search joins the queue and plays", async () => {
  const user = userEvent.setup();
  await renderRoom();

  await user.type(await screen.findByRole("combobox", { name: "Search songs" }), "perfect");
  await user.click(await screen.findByRole("option", { name: /Perfect/ }));

  expect(await screen.findByText("Added “Perfect”.")).toBeInTheDocument();
  expect(await singingNow()).toHaveTextContent("Perfect");
  expect(await upNextTitles()).toEqual([]);
  expect(screen.getByRole("button", { name: "End the song" })).toBeInTheDocument();
  expect(screen.getByRole("combobox", { name: "Search songs" })).toHaveValue("");
});

test("when a song ends, the next one plays", async () => {
  const user = userEvent.setup();
  await renderRoom(["Perfect", "Ngã Tư Không Đèn"]);
  expect(await singingNow()).toHaveTextContent("Perfect");

  await user.click(await screen.findByRole("button", { name: "End the song" }));

  await vi.waitFor(async () => expect(await singingNow()).toHaveTextContent("Ngã Tư Không Đèn"));
  expect(await upNextTitles()).toEqual([]);
});

test("the host skips the song singing now and removes one coming up", async () => {
  const user = userEvent.setup();
  await renderRoom(["Perfect", "Ngã Tư Không Đèn", "Lạc Trôi"]);
  expect(await upNextTitles()).toEqual(["Ngã Tư Không Đèn", "Lạc Trôi"]);

  await user.click(screen.getByRole("button", { name: "Skip" }));
  await vi.waitFor(async () => expect(await singingNow()).toHaveTextContent("Ngã Tư Không Đèn"));
  await user.click(screen.getByRole("button", { name: "Remove Lạc Trôi" }));

  await vi.waitFor(async () => expect(await upNextTitles()).toEqual([]));
});

test("the timer of an earlier add doesn't clear a later add's message", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  onTestFinished(() => void vi.useRealTimers());
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  await renderRoom(["Perfect"]);
  const search = await screen.findByRole("combobox", { name: "Search songs" });

  await user.type(search, "lac");
  await user.click(await screen.findByRole("option", { name: /Lạc Trôi/ }));
  expect(await screen.findByText("Added “Lạc Trôi”.")).toBeInTheDocument();
  await user.type(search, "lac");
  await user.click(await screen.findByRole("option", { name: /Lạc Trôi/ }));
  expect(await screen.findByRole("alert")).toHaveTextContent("“Lạc Trôi” is already in the queue.");
  await vi.advanceTimersByTimeAsync(3000);

  expect(screen.getByRole("alert")).toHaveTextContent("“Lạc Trôi” is already in the queue.");
});

test("when adding a song fails, the room says so and the queue stays", async () => {
  const user = userEvent.setup();
  await renderRoom(["Perfect"]);
  vi.spyOn(api, "addToQueue").mockRejectedValueOnce(new TypeError("Failed to fetch"));

  await user.type(await screen.findByRole("combobox", { name: "Search songs" }), "lac");
  await user.click(await screen.findByRole("option", { name: /Lạc Trôi/ }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Could not add the song. Try again.");
  expect(await upNextTitles()).toEqual([]);
});

test("when removing a song fails, the room says so and the song stays", async () => {
  const user = userEvent.setup();
  vi.spyOn(api, "removeFromQueue").mockRejectedValueOnce(new TypeError("Failed to fetch"));
  await renderRoom(["Perfect", "Lạc Trôi"]);

  await user.click(await screen.findByRole("button", { name: "Remove Lạc Trôi" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Could not remove the song. Try again.",
  );
  expect(await upNextTitles()).toEqual(["Lạc Trôi"]);
});

test("Share copies the room link and says Copied on the button", async () => {
  // user-event stands in for the clipboard.
  const user = userEvent.setup();
  await renderRoom();

  await user.click(await screen.findByRole("button", { name: "Share" }));

  expect(await screen.findByRole("button", { name: "Copied" })).toHaveAttribute(
    "data-status",
    "ok",
  );
  expect(await navigator.clipboard.readText()).toBe(window.location.href);
});

test("a song already in the queue isn't added twice, and the room says so (D74)", async () => {
  const user = userEvent.setup();
  await renderRoom(["Perfect", "Lạc Trôi"]);

  await user.type(await screen.findByRole("combobox", { name: "Search songs" }), "lac");
  await user.click(await screen.findByRole("option", { name: /Lạc Trôi/ }));

  expect(await screen.findByRole("alert")).toHaveTextContent("“Lạc Trôi” is already in the queue.");
  expect(await upNextTitles()).toEqual(["Lạc Trôi"]);
});
