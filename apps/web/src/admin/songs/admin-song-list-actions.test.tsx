import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { renderWithProviders } from "../../test/render";
import { AdminSongList } from "./admin-song-list";

// Its own fake: these actions change seed songs that admin-song-list.test.tsx reads.
vi.mock(import("../../api/api"), () => ({ api: createFakeApi({ signedInAs: "admin" }) }));

const rowOf = (title: string) => {
  const row = screen.getByRole("link", { name: title }).closest("li");
  if (!row) throw new Error(`No row for ${title}`);
  return within(row);
};

test("retry and stop work from the list", async () => {
  const user = userEvent.setup();
  renderWithProviders(<AdminSongList filter="all" />);
  await screen.findByText("Audio · running");

  await user.click(rowOf("Beertalks").getByRole("button", { name: "Retry the Lyrics step" }));
  await user.click(rowOf("Hai Triệu Năm").getByRole("button", { name: "Stop the job" }));

  expect(await rowOf("Beertalks").findByText("Lyrics · queued")).toBeInTheDocument();
  expect(await rowOf("Hai Triệu Năm").findByText("Audio · failed")).toBeInTheDocument();
  expect(screen.getByText("Stopped by an admin")).toBeInTheDocument();
});
