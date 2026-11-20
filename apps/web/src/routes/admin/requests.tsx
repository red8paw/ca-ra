import { createFileRoute } from "@tanstack/react-router";
import { RequestList } from "../../admin/requests/request-list";

export const Route = createFileRoute("/admin/requests")({
  component: RequestList,
});
