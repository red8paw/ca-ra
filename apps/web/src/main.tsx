import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { retry } from "./api/retry";
import "./i18n/i18n";
import "@fontsource-variable/league-spartan";
import "./index.css";
import { routeTree } from "./routeTree.gen";

// A short cross-fade between pages (View Transitions; off with reduced motion, in index.css).
// Back to the songs comes back to the same place in the list (D60).
const router = createRouter({ routeTree, defaultViewTransition: true, scrollRestoration: true });
// A swipe back on iPhone already animates: don't cross-fade after it (capture: before the router's listener).
addEventListener(
  "popstate",
  (event) => {
    if (event.hasUAVisualTransition) router.shouldViewTransition = false;
  },
  { capture: true },
);

declare module "@tanstack/react-router" {
  // oxlint-disable-next-line typescript/consistent-type-definitions -- declaration merging
  interface Register {
    router: typeof router;
  }
}

// No persister: the Query cache is in memory only, so a reload fetches again.
const queryClient = new QueryClient({ defaultOptions: { queries: { retry } } });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
