import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { routeTree } from "../routeTree.gen";

/** Renders `ui` with a fresh query cache and a router, so `useQuery` and `<Link>` work. Returns the router to check navigation. */
export const renderWithProviders = (ui: ReactNode) => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createRouter({
    routeTree: createRootRoute({ component: () => ui }),
    history: createMemoryHistory(),
  });
  const result = render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { ...result, router };
};

/** Renders the whole app at `path` (the real route tree), as a user would land on it. */
export const renderRoute = async (path: string) => {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  // Each route's page is its own chunk (D38). Load them all first: in a full parallel run, a file's first
  // import of a page takes longer than findBy's 1 s, and the first test failed with an empty page.
  for (const route of Object.values(router.routesById)) await router.loadRouteChunk(route);
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
};
