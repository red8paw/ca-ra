import { queryOptions } from "@tanstack/react-query";
import { api } from "../api/api";

// The published songs: the home list, the favourites row and the search box share one query.
export const songsQuery = queryOptions({
  queryKey: ["songs"],
  queryFn: () => api.listSongs(),
  // D80: songs change only when an admin publishes; the admin's tab refreshes at once.
  staleTime: 5 * 60_000,
  // The player doesn't read the songs, so after 5 minutes of singing they would be dropped. Back would then find
  // a short "Loading" page and lose its scroll position (D60).
  gcTime: Infinity,
});
