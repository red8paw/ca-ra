import { ApiError } from "@ca-ra/supabase-api";
import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { api } from "../api/api";
import { renderWithProviders } from "../test/render";
import { SongList } from "./song-list";

vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "user" }) }));

test("lists the published songs, each linking to its player", async () => {
  renderWithProviders(<SongList />);

  const link = await screen.findByRole("link", { name: /Ngã Tư Không Đèn/ });
  expect(link).toHaveAttribute("href", expect.stringMatching(/^\/songs\/.+/));
  expect(screen.queryByText("Chuyện Dở Dang")).not.toBeInTheDocument();
});

test("shows an error when the songs fail to load", async () => {
  vi.spyOn(api, "listSongs").mockRejectedValue(new ApiError("forbidden"));
  renderWithProviders(<SongList />);

  expect(await screen.findByRole("alert")).toHaveTextContent("Could not load songs.");
});
