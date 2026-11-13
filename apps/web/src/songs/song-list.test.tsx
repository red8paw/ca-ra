import { ApiError } from "@ca-ra/supabase-api";
import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { api } from "../api/api";
import { SongList } from "./song-list";

vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "user" }) }));

const renderSongList = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <SongList />
    </QueryClientProvider>,
  );
};

test("lists the published songs", async () => {
  renderSongList();

  expect(await screen.findByText("Ngã Tư Không Đèn")).toBeInTheDocument();
  expect(screen.queryByText("Chuyện Dở Dang")).not.toBeInTheDocument();
});

test("shows an error when the songs fail to load", async () => {
  vi.spyOn(api, "listSongs").mockRejectedValue(new ApiError("forbidden"));
  renderSongList();

  expect(await screen.findByRole("alert")).toHaveTextContent("Could not load songs.");
});
