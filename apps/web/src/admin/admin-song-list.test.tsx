import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { api } from "../api/api";
import { renderWithProviders } from "../test/render";
import { AdminSongList } from "./admin-song-list";

vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "admin" }) }));

test("shows every song with its stage, its current job and the job's error", async () => {
  renderWithProviders(<AdminSongList />);

  expect(await screen.findByText("Cá Hồi Hoang · Lyrics · failed")).toBeInTheDocument();
  expect(
    screen.getByText("No lyrics found on LRCLIB for 'Cá Hồi Hoang — Beertalks'"),
  ).toBeVisible();
  expect(screen.getByText("Đen · Audio · running")).toBeInTheDocument();
  expect(screen.getByText("Ngọt · Review")).toBeInTheDocument();
});

test("shows an error when the songs can't load", async () => {
  vi.spyOn(api, "listAdminSongs").mockRejectedValue(new TypeError("Failed to fetch"));
  renderWithProviders(<AdminSongList />);

  expect(await screen.findByRole("alert")).toHaveTextContent("Could not load songs.");
});
