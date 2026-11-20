import { queryOptions } from "@tanstack/react-query";
import { api } from "../../api/api";
import { refetchWhileActive } from "./refetch";

// The list and the song page share one query: the page picks its song with `select`.
export const adminSongsQuery = queryOptions({
  queryKey: ["admin", "songs"],
  queryFn: () => api.listAdminSongs(),
  refetchInterval: (query) =>
    refetchWhileActive(query.state.data?.map((song) => song.currentJob?.status) ?? []),
});
