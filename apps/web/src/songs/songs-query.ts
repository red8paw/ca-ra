import { queryOptions } from "@tanstack/react-query";
import { api } from "../api/api";

// The published songs: the home list, the favourites row and the search box share one query.
// INTERVIEW: server state lives in TanStack Query: one key, one fetch, cached and shared by 3 places. No zustand/redux: nothing global is left to store.
export const songsQuery = queryOptions({
  queryKey: ["songs"],
  queryFn: () => api.listSongs(),
  // INTERVIEW: staleTime = how long data counts as fresh (no refetch on Home / tab focus). Picked per query from how the data changes: 5 min / Infinity / 0.
  // D80: songs change only when an admin publishes; the admin's tab refreshes at once.
  staleTime: 5 * 60_000,
  // The player doesn't read the songs, so after 5 minutes of singing they would be dropped. Back would then find
  // a short "Loading" page and lose its scroll position (D60).
  gcTime: Infinity,
});
