import { ApiError, type Api } from "@ca-ra/supabase-api";
import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { ApiProvider } from "../api/api-provider";
import { SongList } from "./song-list";

const renderSongList = (api: Api) => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <ApiProvider api={api}>
      <QueryClientProvider client={queryClient}>
        <SongList />
      </QueryClientProvider>
    </ApiProvider>,
  );
};

test("lists the published songs", async () => {
  renderSongList(createFakeApi({ signedInAs: "user" }));

  expect(await screen.findByText("Ngã Tư Không Đèn")).toBeInTheDocument();
  expect(screen.queryByText("Chuyện Dở Dang")).not.toBeInTheDocument();
});

test("shows an error when the songs fail to load", async () => {
  const api = createFakeApi({ signedInAs: "user" });
  renderSongList({ ...api, listSongs: () => Promise.reject(new ApiError("forbidden")) });

  expect(await screen.findByRole("alert")).toHaveTextContent("Could not load songs.");
});
