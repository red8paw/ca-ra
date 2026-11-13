import { createFileRoute } from "@tanstack/react-router";
import { SongList } from "../songs/song-list";

export const Route = createFileRoute("/")({
  component: SongList,
});
