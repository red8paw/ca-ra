import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Thumbnail } from "../songs/thumbnail";
import { chip } from "../ui/controls";
import { adminSongsQuery } from "./admin-songs-query";
import { RetryButton, StopButton } from "./job-buttons";
import { StageBadge } from "./stage-badge";
import { matchesFilter, songFilters, type SongFilter } from "./song-filters";

/** Every song with its stage and current job. The filter lives in the URL, so a reload keeps it. */
export const AdminSongList = ({ filter }: { filter: SongFilter }) => {
  const { t } = useTranslation();
  const songs = useQuery(adminSongsQuery);

  if (songs.isPending) return <p className="text-ink-muted">{t("admin.songs.loading")}</p>;
  if (songs.isError) return <p role="alert">{t("admin.songs.loadError")}</p>;

  const shown = songs.data.filter((song) => matchesFilter(song, filter));
  return (
    <>
      <nav aria-label={t("admin.songs.filter")} className="mb-4 flex flex-wrap gap-2">
        {songFilters.map((f) => (
          <Link
            key={f}
            to="/admin/songs"
            search={{ filter: f === "all" ? undefined : f }}
            // The filter prop marks the chosen chip; explicitUndefined stops the router from also marking
            // "All" (filter undefined matched ?filter=failed as a subset).
            aria-current={f === filter ? "page" : undefined}
            activeOptions={{ explicitUndefined: true }}
            className={chip}
          >
            {t(`admin.songs.filters.${f}`)} (
            {songs.data.filter((song) => matchesFilter(song, f)).length})
          </Link>
        ))}
      </nav>
      {shown.length === 0 && <p>{t("admin.songs.none")}</p>}
      {/* A row as wide as it needs: the actions stay near their song on wide screens. */}
      <ul className="max-w-4xl divide-y divide-line border-y border-line">
        {shown.map((song) => (
          // Phones: the badge and actions under the title, next to the thumbnail. From 640 px: one row.
          <li
            key={song.id}
            className="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 py-3 sm:grid-cols-[7rem_minmax(0,1fr)_auto]"
          >
            <Thumbnail
              thumbnail={song.thumbnail}
              sizes="112px"
              className="w-28 rounded-lg max-sm:row-span-2"
            />
            <div className="min-w-0">
              <Link
                to="/admin/songs/$songId"
                params={{ songId: song.id }}
                search={{ filter: filter === "all" ? undefined : filter }}
                className="line-clamp-2 font-semibold hover:underline"
              >
                {song.title}
              </Link>
              <span className="block truncate text-sm text-ink-muted">{song.artist}</span>
              {song.currentJob?.error && (
                <span className="mt-1 block text-sm text-danger">{song.currentJob.error}</span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 max-sm:col-start-2 sm:justify-end">
              <StageBadge song={song} job />
              <RetryButton song={song} />
              <StopButton song={song} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
};
