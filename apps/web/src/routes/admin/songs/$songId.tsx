import { createFileRoute } from "@tanstack/react-router";
import { AdminSongPage } from "../../../admin/admin-song-page";

// oxlint-disable-next-line react/only-export-components -- a route file exports `Route` with its component (D38)
const AdminSongRoute = () => <AdminSongPage songId={Route.useParams().songId} />;

export const Route = createFileRoute("/admin/songs/$songId")({
  component: AdminSongRoute,
});
