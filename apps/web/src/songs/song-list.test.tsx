import { ApiError } from "@ca-ra/supabase-api";
import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import { api } from "../api/api";
import { renderWithProviders } from "../test/render";
import { SongList } from "./song-list";

// INTERVIEW: vi.mock swaps the whole module for the fake (real rules + seed), not vi.fn() stubs that return only what I type. import() = type-checked path.
vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "user" }) }));
// Spies keep the real code. SongList calls useQuery once per render, so the calls count renders.
vi.mock(import("@tanstack/react-query"), { spy: true });

// jsdom has no layout: every row would be 0 px tall, and the virtualizer would skip the first ones (D60).
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(88);
});

test("lists the published songs, each linking to its player", async () => {
  renderWithProviders(<SongList view="grid" />);

  const link = await screen.findByRole("link", { name: /Ngã Tư Không Đèn/ });
  expect(link).toHaveAttribute("href", expect.stringMatching(/^\/songs\/.+/));
  // INTERVIEW: the fake hides unpublished songs, same rule as RLS (proven by contract.test.ts). A stub could never test this.
  expect(screen.queryByText("Chuyện Dở Dang")).not.toBeInTheDocument();
});

test("shows an error when the songs fail to load", async () => {
  // INTERVIEW: spyOn breaks one method in one test; the rest stays the real fake. restoreMocks (vite.config.ts) undoes it.
  vi.spyOn(api, "listSongs").mockRejectedValue(new ApiError("forbidden"));
  renderWithProviders(<SongList view="grid" />);

  expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't load the songs");
});

test("Try again loads the songs after a failure", async () => {
  const user = userEvent.setup();
  // INTERVIEW: fails once, then the real fake answers: that's how Try again is tested.
  vi.spyOn(api, "listSongs").mockRejectedValueOnce(new ApiError("forbidden"));
  renderWithProviders(<SongList view="grid" />);

  await user.click(await screen.findByRole("button", { name: "Try again" }));

  expect(await screen.findByRole("link", { name: /Ngã Tư Không Đèn/ })).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("does not render again when its parent does", async () => {
  const Parent = () => {
    const [count, setCount] = useState(0);
    return (
      <>
        <button onClick={() => setCount(count + 1)}>Render the parent</button>
        <SongList view="grid" />
      </>
    );
  };
  renderWithProviders(<Parent />);
  await screen.findByRole("link", { name: /Ngã Tư Không Đèn/ });
  const renders = vi.mocked(useQuery).mock.calls.length;

  await userEvent.click(screen.getByRole("button", { name: "Render the parent" }));

  expect(useQuery).toHaveBeenCalledTimes(renders);
});

test("a language shows only that language's songs, each with its length", async () => {
  renderWithProviders(<SongList language="en" view="grid" />);

  expect(await screen.findByRole("link", { name: /Shape of You/ })).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: /Ngã Tư Không Đèn/ })).not.toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: /Shape of You.*Ed Sheeran · \d+:\d\d/ }),
  ).toBeInTheDocument();
});

test("a language with no songs says so", async () => {
  vi.spyOn(api, "listSongs").mockResolvedValue(
    (await createFakeApi({ signedInAs: "user" }).listSongs()).filter((s) => s.language === "vi"),
  );
  renderWithProviders(<SongList language="en" view="grid" />);

  expect(await screen.findByText("No songs here yet.")).toBeInTheDocument();
});

test("each song tells screen readers its place in the whole list (D60)", async () => {
  renderWithProviders(<SongList view="list" />);
  await screen.findByRole("link", { name: /Ngã Tư Không Đèn/ });

  const items = screen.getAllByRole("listitem");
  const count = String((await api.listSongs()).length);
  expect(items[0]).toHaveAttribute("aria-posinset", "1");
  expect(items.every((item) => item.getAttribute("aria-setsize") === count)).toBe(true);
});
