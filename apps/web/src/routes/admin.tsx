import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { AdminGate } from "../admin/admin-gate";

// The router sets aria-current="page" on the active tab. The transparent outline shows in forced colours
// (Windows high contrast), where the background goes; not while focused, so the focus ring stays.
const tab =
  "rounded-full px-4 py-1.5 text-ink-muted transition-colors hover:text-ink aria-[current=page]:bg-ink aria-[current=page]:text-bg aria-[current=page]:not-focus-visible:outline aria-[current=page]:not-focus-visible:outline-transparent";

// oxlint-disable-next-line react/only-export-components -- a route file exports `Route` with its component (D38)
const AdminLayout = () => {
  const { t } = useTranslation();
  return (
    <AdminGate>
      <nav
        aria-label={t("admin.nav")}
        className="mb-6 inline-flex rounded-full bg-ink/10 p-1 text-sm font-medium"
      >
        <Link to="/admin/requests" className={tab}>
          {t("admin.requests.title")}
        </Link>
        <Link to="/admin/songs" className={tab}>
          {t("admin.songs.title")}
        </Link>
      </nav>
      <Outlet />
    </AdminGate>
  );
};

export const Route = createFileRoute("/admin")({
  component: AdminLayout,
});
