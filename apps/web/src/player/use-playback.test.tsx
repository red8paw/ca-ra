import { createFakeApi } from "@ca-ra/backend-api/fake";
import { focusManager, onlineManager } from "@tanstack/react-query";
import { act, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { api } from "../api/api";
import { renderWithProviders } from "../test/render";
import { usePlayback } from "./use-playback";

vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "user" }) }));
vi.mock(import("./fetch-synced-lyrics"), () => ({
  fetchSyncedLyrics: async () => ({ version: "2.0", words: [], lines: [] }),
}));

const Probe = () => {
  const { sources, lyrics } = usePlayback("XXTST2600001");
  return (
    <p>
      {sources.data && "sources"} {lyrics.data && "lyrics"}
    </p>
  );
};

test("the playback links are fetched once: a new link would restart the song", async () => {
  const getSources = vi.spyOn(api, "getPlaybackSources");
  renderWithProviders(<Probe />);
  expect(await screen.findByText("sources lyrics")).toBeInTheDocument();

  // What makes React Query refetch a stale query: the window gets focus again, the network comes back.
  act(() => {
    focusManager.setFocused(false);
    focusManager.setFocused(true);
    onlineManager.setOnline(false);
    onlineManager.setOnline(true);
  });

  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(getSources).toHaveBeenCalledTimes(1);
});
