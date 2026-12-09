import { createFakeApi } from "@ca-ra/backend-api/fake";
import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { api } from "../api/api";
import { renderRoute } from "../test/render";

vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "user" }) }));

test("an unknown URL says so and links back to the songs", async () => {
  await renderRoute("/no-such-page");

  expect(
    await screen.findByRole("heading", { name: "This page does not exist." }),
  ).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Back to the songs" })).toHaveAttribute("href", "/");
});

test("a song that doesn't exist says so, not that loading failed", async () => {
  await renderRoute("/songs/00000000-0000-4000-8000-000000000000");

  expect(
    await screen.findByRole("heading", { name: "This song does not exist." }),
  ).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("a song whose files can't load says so, and links back to the songs", async () => {
  const song = (await api.listSongs())[0];
  if (!song) throw new Error("No seed song");
  vi.spyOn(api, "getPlaybackSources").mockRejectedValue(new TypeError("Failed to fetch"));
  await renderRoute(`/songs/${song.id}`);

  expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't load this song");
  expect(screen.getByRole("link", { name: "Back to the songs" })).toHaveAttribute("href", "/");
});

test("the player names the browser tab after the song", async () => {
  const song = (await createFakeApi({ signedInAs: "user" }).listSongs())[0];
  if (!song) throw new Error("No seed song");
  await renderRoute(`/songs/${song.id}`);

  await vi.waitFor(() => expect(document.title).toBe(`Cà Ra - ${song.title}`));
});

test("the browser tab at / says Cà Ra - Songs", async () => {
  await renderRoute("/");

  await vi.waitFor(() => expect(document.title).toBe("Cà Ra - Songs"));
});

test.each([
  ["/", "All"],
  ["/?lang=vi", "Vietnamese"],
])("at %s only the chosen language is current", async (path, current) => {
  await renderRoute(path);

  const languages = await screen.findByRole("navigation", { name: "Song language" });
  const active = languages.querySelectorAll("[aria-current=page]");
  expect([...active].map((link) => link.textContent)).toEqual([current]);
});

test("typing a search keeps the chosen language", async () => {
  await renderRoute("/?lang=vi");
  const search = await screen.findByRole("combobox", { name: "Search songs" });

  await userEvent.type(search, "son");

  const languages = screen.getByRole("navigation", { name: "Song language" });
  await vi.waitFor(() =>
    expect(
      [...languages.querySelectorAll("[aria-current=page]")].map((a) => a.textContent),
    ).toEqual(["Vietnamese"]),
  );
});

test("the list view is pressed when chosen and stays chosen on this device (D60)", async () => {
  await renderRoute("/");
  const list = await screen.findByRole("button", { name: "List" });
  expect(screen.getByRole("button", { name: "Grid" })).toHaveAttribute("aria-pressed", "true");

  await userEvent.click(list);

  expect(list).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: "Grid" })).toHaveAttribute("aria-pressed", "false");
  expect(localStorage.getItem("ca-ra.songView")).toBe("list");
  localStorage.clear();
});
