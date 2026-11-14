import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { routeTree } from "../routeTree.gen";

vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "user" }) }));

const renderAt = (path: string) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <RouterProvider
        router={createRouter({
          routeTree,
          history: createMemoryHistory({ initialEntries: [path] }),
        })}
      />
    </QueryClientProvider>,
  );

test("an unknown URL says so and links back to the songs", async () => {
  renderAt("/no-such-page");

  expect(
    await screen.findByRole("heading", { name: "This page does not exist." }),
  ).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Back to the songs" })).toHaveAttribute("href", "/");
});

test("a song that doesn't exist says so, not that loading failed", async () => {
  renderAt("/songs/00000000-0000-4000-8000-000000000000");

  expect(
    await screen.findByRole("heading", { name: "This song does not exist." }),
  ).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("the player names the browser tab after the song", async () => {
  const song = (await createFakeApi({ signedInAs: "user" }).listSongs())[0];
  if (!song) throw new Error("No seed song");
  renderAt(`/songs/${song.id}`);

  await vi.waitFor(() => expect(document.title).toBe(`${song.title} · ca-ra`));
});

test.each([
  ["/", "All"],
  ["/?lang=vi", "Vietnamese"],
])("at %s only the chosen language is current", async (path, current) => {
  renderAt(path);

  const languages = await screen.findByRole("navigation", { name: "Song language" });
  const active = languages.querySelectorAll("[aria-current=page]");
  expect([...active].map((link) => link.textContent)).toEqual([current]);
});

test("typing a search keeps the chosen language", async () => {
  renderAt("/?lang=vi");
  const search = await screen.findByRole("combobox", { name: "Search songs" });

  await userEvent.type(search, "son");

  const languages = screen.getByRole("navigation", { name: "Song language" });
  await vi.waitFor(() =>
    expect(
      [...languages.querySelectorAll("[aria-current=page]")].map((a) => a.textContent),
    ).toEqual(["Vietnamese"]),
  );
});
