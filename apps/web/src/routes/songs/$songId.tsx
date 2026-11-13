import { createFileRoute } from "@tanstack/react-router";
import { PlayerPage } from "../../player/player-page";

// oxlint-disable-next-line react/only-export-components -- a route file exports `Route` with its component (D38)
const SongRoute = () => <PlayerPage songId={Route.useParams().songId} />;

export const Route = createFileRoute("/songs/$songId")({
  component: SongRoute,
});
