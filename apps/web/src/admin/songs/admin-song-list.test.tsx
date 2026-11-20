import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { api } from "../../api/api";
import { renderWithProviders } from "../../test/render";
import { AdminSongList } from "./admin-song-list";

vi.mock(import("../../api/api"), () => ({ api: createFakeApi({ signedInAs: "admin" }) }));

// A row holds the title link, the artist, the stage badge (with the job's status) and the job's error.
const rowText = (title: string) =>
  screen.getByRole("link", { name: title }).closest("li")?.textContent;

test("shows every song with its stage, its current job and the job's error", async () => {
  renderWithProviders(<AdminSongList filter="all" />);

  await screen.findByRole("link", { name: "Beertalks" });
  expect(rowText("Beertalks")).toBe(
    "BeertalksCá Hồi HoangNo lyrics found on LRCLIB for 'Cá Hồi Hoang — Beertalks'Lyrics · failedRetry the Lyrics step",
  );
  expect(rowText("Hai Triệu Năm")).toBe("Hai Triệu NămĐenAudio · runningStop the job");
  expect(rowText("Chuyện Dở Dang")).toBe("Chuyện Dở DangNgọtReview");
});

test("the filter shows only failed songs; each filter link has its count and a URL", async () => {
  renderWithProviders(<AdminSongList filter="failed" />);

  await screen.findByRole("link", { name: "Beertalks" });
  expect(screen.queryByRole("link", { name: "Chuyện Dở Dang" })).not.toBeInTheDocument();
  const filters = within(screen.getByRole("navigation", { name: "Filter songs" }));
  expect(filters.getByRole("link", { name: "Failed (2)" })).toHaveAttribute("aria-current", "page");
  expect(filters.getByRole("link", { name: "In progress (1)" })).toHaveAttribute(
    "href",
    "/admin/songs?filter=active",
  );
  expect(filters.getByRole("link", { name: /^All \(\d+\)$/ })).toHaveAttribute(
    "href",
    "/admin/songs",
  );
});

test("an empty filter says so", async () => {
  vi.spyOn(api, "listAdminSongs").mockResolvedValueOnce([]);
  renderWithProviders(<AdminSongList filter="failed" />);

  expect(await screen.findByText("No songs here.")).toBeInTheDocument();
});

test("shows an error when the songs can't load", async () => {
  vi.spyOn(api, "listAdminSongs").mockRejectedValue(new TypeError("Failed to fetch"));
  renderWithProviders(<AdminSongList filter="all" />);

  expect(await screen.findByRole("alert")).toHaveTextContent("Could not load songs.");
});
