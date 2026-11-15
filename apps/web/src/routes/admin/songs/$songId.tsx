import { createFileRoute } from "@tanstack/react-router";
import { AdminSongPage } from "../../../admin/admin-song-page";
import { songFilterSearchSchema } from "../../../admin/song-filters";

// oxlint-disable-next-line react/only-export-components -- a route file exports `Route` with its component (D38)
const AdminSongRoute = () => (
  <AdminSongPage songId={Route.useParams().songId} listFilter={Route.useSearch().filter} />
);

export const Route = createFileRoute("/admin/songs/$songId")({
  validateSearch: songFilterSearchSchema,
  component: AdminSongRoute,
});
