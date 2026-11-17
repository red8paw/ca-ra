import { createFileRoute } from "@tanstack/react-router";
import { AddSong } from "../../admin/add-song";

export const Route = createFileRoute("/admin/add")({
  component: AddSong,
});
