import { queryOptions } from "@tanstack/react-query";
import { api } from "../api/api";

// D53: the signed-in user's starred song ids. The player's star and the home page share it.
export const favoritesQuery = queryOptions({
  queryKey: ["favorites"],
  queryFn: () => api.listFavoriteSongIds(),
  // D80: only this user changes them, and the star updates the cache itself.
  staleTime: 5 * 60_000,
});
