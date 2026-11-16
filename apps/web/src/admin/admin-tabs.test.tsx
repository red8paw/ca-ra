import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { renderRoute } from "../test/render";

vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "admin" }) }));

// The tabs are styled by aria-current, which the router sets on the active link (not a documented API).
test("the active admin tab is marked as the current page, with a filter too", async () => {
  renderRoute("/admin/songs?filter=failed");

  expect(await screen.findByRole("link", { name: "Songs" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  expect(screen.getByRole("link", { name: "Requests" })).not.toHaveAttribute("aria-current");
});

test.each([
  ["/admin/songs", /^All/],
  ["/admin/songs?filter=failed", /^Failed/],
])("at %s only the chosen song filter is current", async (path, current) => {
  renderRoute(path);

  const filters = await screen.findByRole("navigation", { name: "Filter songs" });
  const active = filters.querySelectorAll("[aria-current=page]");
  expect(active).toHaveLength(1);
  expect(active[0]?.textContent).toMatch(current);
});

test("the tabs count what needs the admin: open requests, failed songs", async () => {
  renderRoute("/admin/songs");

  expect(await screen.findByRole("link", { name: "Requests 14 open" })).toBeInTheDocument();
  expect(await screen.findByRole("link", { name: "Songs 2 failed" })).toBeInTheDocument();
});

test("a song opened from a filtered list links back to that filter", async () => {
  renderRoute("/admin/songs?filter=failed");
  const song = await screen.findByRole("link", { name: "Beertalks" });
  expect(song).toHaveAttribute("href", expect.stringMatching(/\?filter=failed$/));

  await userEvent.setup().click(song);

  expect(await screen.findByRole("link", { name: "Songs" })).toHaveAttribute(
    "href",
    "/admin/songs?filter=failed",
  );
});
