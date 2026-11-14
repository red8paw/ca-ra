import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { AdminGate } from "../admin/admin-gate";
import { chip } from "../ui/controls";

// oxlint-disable-next-line react/only-export-components -- a route file exports `Route` with its component (D38)
const AdminLayout = () => {
  const { t } = useTranslation();
  return (
    <AdminGate>
      <nav
        aria-label={t("admin.nav")}
        className="mb-6 inline-flex rounded-full bg-ink/10 p-1 text-sm font-medium"
      >
        <Link to="/admin/requests" className={chip}>
          {t("admin.requests.title")}
        </Link>
        <Link to="/admin/songs" className={chip}>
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
