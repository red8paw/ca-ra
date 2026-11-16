import { createFileRoute } from "@tanstack/react-router";
import { RoomPage } from "../../rooms/room-page";

// oxlint-disable-next-line react/only-export-components -- a route file exports `Route` with its component (D38)
const RoomRoute = () => <RoomPage roomId={Route.useParams().roomId} />;

export const Route = createFileRoute("/rooms/$roomId")({
  component: RoomRoute,
});
