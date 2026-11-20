import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { AdminGate } from "../admin/admin-gate";
import { adminSongsQuery } from "../admin/songs/admin-songs-query";
import { requestsQuery } from "../admin/requests/requests-query";
import { matchesFilter } from "../admin/songs/song-filters";
import { useIsAdmin } from "../auth/use-profile";
import { segment, segmentGroup } from "../components/controls";
import { useDocumentTitle } from "../ui/use-document-title";

// oxlint-disable-next-line react/only-export-components -- a route file exports `Route` with its component (D38)
const CountBadge = ({
  count,
  label,
  danger = false,
}: {
  count: number | undefined;
  label: string;
  danger?: boolean;
}) =>
  count ? (
    <span
      className={`min-w-5 px-1.5 text-center text-xs leading-5 font-semibold ${danger ? "bg-danger text-bg" : "bg-ink/15 in-aria-[current=page]:bg-bg/25"}`}
    >
      {/* The spaces are text nodes: an element's own text is trimmed for its accessible name. */}
      {count} <span className="sr-only">{label}</span>
    </span>
  ) : null;

// oxlint-disable-next-line react/only-export-components -- a route file exports `Route` with its component (D38)
const AdminLayout = () => {
  const { t } = useTranslation();
  useDocumentTitle(t("pageTitle.admin"));
  // What needs the admin: open requests, and songs whose job failed. Both queries are the pages' own (cached).
  const isAdmin = useIsAdmin();
  const requests = useQuery({ ...requestsQuery, enabled: isAdmin });
  const failed = useQuery({
    ...adminSongsQuery,
    enabled: isAdmin,
    select: (songs) => songs.filter((song) => matchesFilter(song, "failed")).length,
  });
  return (
    <AdminGate>
      <nav aria-label={t("admin.nav")} className={`mb-6 w-fit ${segmentGroup}`}>
        <Link to="/admin/requests" className={`${segment} grid-flow-col gap-2`}>
          {t("admin.requests.title")}{" "}
          <CountBadge count={requests.data?.length} label={t("admin.requests.open")} />
        </Link>
        <Link to="/admin/songs" className={`${segment} grid-flow-col gap-2`}>
          {t("admin.songs.title")}{" "}
          <CountBadge count={failed.data} label={t("admin.songs.failedCount")} danger />
        </Link>
        <Link to="/admin/add" className={segment}>
          {t("admin.add.title")}
        </Link>
      </nav>
      <Outlet />
    </AdminGate>
  );
};

export const Route = createFileRoute("/admin")({
  component: AdminLayout,
});
