import { createFileRoute, redirect } from "@tanstack/react-router";

// `/admin` has no page of its own: open the first tab.
export const Route = createFileRoute("/admin/")({
  beforeLoad: () => {
    throw redirect({ to: "/admin/requests", replace: true });
  },
});
