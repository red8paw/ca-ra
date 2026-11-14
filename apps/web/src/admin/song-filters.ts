import type { AdminSong } from "@ca-ra/supabase-api";

export const songFilters = ["all", "failed", "active", "review", "published"] as const;
export type SongFilter = (typeof songFilters)[number];

/** Which songs a filter of the admin song list shows. */
export const matchesFilter = (song: AdminSong, filter: SongFilter): boolean => {
  const status = song.currentJob?.status;
  switch (filter) {
    case "all":
      return true;
    case "failed":
      return status === "failed";
    case "active":
      return status === "queued" || status === "running";
    case "review":
    case "published":
      return song.stage === filter;
  }
};
