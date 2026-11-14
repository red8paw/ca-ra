import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { routeTree } from "../routeTree.gen";

vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "admin" }) }));

// The tabs are styled by aria-current, which the router sets on the active link (not a documented API).
test("the active admin tab is marked as the current page, with a filter too", async () => {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ["/admin/songs?filter=failed"] }),
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );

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
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );

  const filters = await screen.findByRole("navigation", { name: "Filter songs" });
  const active = filters.querySelectorAll("[aria-current=page]");
  expect(active).toHaveLength(1);
  expect(active[0]?.textContent).toMatch(current);
});
