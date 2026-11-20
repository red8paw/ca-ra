import { createFileRoute } from "@tanstack/react-router";
import { AdminSongList } from "../../../admin/songs/admin-song-list";
import { songFilterSearchSchema } from "../../../admin/songs/song-filters";

// oxlint-disable-next-line react/only-export-components -- a route file exports `Route` with its component (D38)
const AdminSongsPage = () => <AdminSongList filter={Route.useSearch().filter ?? "all"} />;

export const Route = createFileRoute("/admin/songs/")({
  validateSearch: songFilterSearchSchema,
  component: AdminSongsPage,
});
