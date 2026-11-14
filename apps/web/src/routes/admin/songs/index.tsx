import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { AdminSongList } from "../../../admin/admin-song-list";
import { songFilters } from "../../../admin/song-filters";

// D21: the URL is user input. An unknown filter shows every song.
const adminSongsSearchSchema = z.object({
  filter: z.enum(songFilters).optional().catch(undefined),
});

// oxlint-disable-next-line react/only-export-components -- a route file exports `Route` with its component (D38)
const AdminSongsPage = () => <AdminSongList filter={Route.useSearch().filter ?? "all"} />;

export const Route = createFileRoute("/admin/songs/")({
  validateSearch: adminSongsSearchSchema,
  component: AdminSongsPage,
});
