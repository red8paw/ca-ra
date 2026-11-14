import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { api } from "../api/api";
import { renderWithProviders } from "../test/render";
import { FavoriteSongs } from "./favorite-songs";

vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "user" }) }));

test("no favourites: nothing at all", async () => {
  const loaded = vi.spyOn(api, "listFavoriteSongIds");
  const { container } = renderWithProviders(<FavoriteSongs />);

  await vi.waitFor(() => expect(loaded).toHaveResolved());
  expect(screen.queryByRole("heading", { name: "Your favourites" })).not.toBeInTheDocument();
  expect(container).toBeEmptyDOMElement();
});

test("lists the starred songs under their own heading", async () => {
  const song = (await api.listSongs()).find((s) => s.title === "Ngã Tư Không Đèn");
  if (!song) throw new Error("No seed song");
  await api.setFavorite({ songId: song.id, favorite: true });

  renderWithProviders(<FavoriteSongs />);

  const section = await screen.findByRole("region", { name: "Your favourites" });
  expect(section).toHaveTextContent("Ngã Tư Không Đèn");
  expect(section.querySelectorAll("li")).toHaveLength(1);

  // Tests in this file share the fake: leave it as it was.
  await api.setFavorite({ songId: song.id, favorite: false });
});
