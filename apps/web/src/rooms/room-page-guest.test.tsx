import { screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { renderRoute } from "../test/render";

// Two users of one fake database: the admin hosts, the app is signed in as a guest.
const fake = await vi.hoisted(async () => {
  const { createFakeApi, createFakeDb } = await import("@ca-ra/supabase-api/fake");
  const db = createFakeDb();
  return {
    host: createFakeApi({ signedInAs: "admin", db }),
    guest: createFakeApi({ signedInAs: "user", db }),
  };
});
vi.mock(import("../api/api"), () => ({ api: fake.guest }));

/** A room the host started, with Perfect queued; the guest opens its link. */
const openHostsRoom = async () => {
  const room = await fake.host.createRoom();
  const perfect = (await fake.host.listSongs()).find((s) => s.title === "Perfect");
  await fake.host.addToQueue({ roomId: room.id, songId: perfect?.id ?? "" });
  renderRoute(`/rooms/${room.id}`);
  return screen.findByRole("list", { name: "Queue" });
};

test("a guest sees the queue, but no player and no skip or remove", async () => {
  const queue = await openHostsRoom();

  expect(within(queue).getByText("Perfect")).toBeInTheDocument();
  expect(within(queue).getByText("Singing now")).toBeInTheDocument();
  expect(screen.getByRole("heading", { level: 1, name: "Karaoke room" })).toBeInTheDocument();
  expect(screen.getByText(/they play in order on the host’s screen/)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Skip" })).not.toBeInTheDocument();
});

test("the browser tab names the song the room is on, for a guest too", async () => {
  await openHostsRoom();

  await vi.waitFor(() => expect(document.title).toBe("Cà Ra - Perfect"));
});

test("a guest's song joins the end of the queue", async () => {
  const user = userEvent.setup();
  const queue = await openHostsRoom();

  await user.type(screen.getByRole("combobox", { name: "Search songs" }), "ngã tư");
  await user.click(await screen.findByRole("option", { name: /Ngã Tư Không Đèn/ }));

  await vi.waitFor(() =>
    expect(
      within(queue)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual([expect.stringContaining("Perfect"), expect.stringContaining("Ngã Tư Không Đèn")]),
  );
});

test.each([
  ["an unknown room", "00000000-0000-4000-8000-000000000000"],
  ["a link that isn't a room id", "not-a-room"],
])("%s says so", async (_, roomId) => {
  renderRoute(`/rooms/${roomId}`);

  expect(
    await screen.findByRole("heading", { name: "This room does not exist." }),
  ).toBeInTheDocument();
});
