import { createFileRoute } from "@tanstack/react-router";
import { AdminSongList } from "../../../admin/admin-song-list";

export const Route = createFileRoute("/admin/songs/")({
  component: AdminSongList,
});
