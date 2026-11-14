import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { AdminGate } from "../admin/admin-gate";

// oxlint-disable-next-line react/only-export-components -- a route file exports `Route` with its component (D38)
const AdminLayout = () => {
  const { t } = useTranslation();
  return (
    <AdminGate>
      <nav aria-label={t("admin.nav")} className="mb-6 flex gap-4">
        <Link to="/admin/requests" activeProps={{ className: "font-bold" }}>
          {t("admin.requests.title")}
        </Link>
        <Link to="/admin/songs" activeProps={{ className: "font-bold" }}>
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
