import type { AdminSong } from "@ca-ra/supabase-api";
import { z } from "zod";

export const songFilters = ["all", "failed", "active", "review", "published"] as const;
export type SongFilter = (typeof songFilters)[number];

// D21: the URL is user input. An unknown filter shows every song. The song page keeps it for its back link.
export const songFilterSearchSchema = z.object({
  filter: z.enum(songFilters).optional().catch(undefined),
});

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
