import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Thumbnail } from "../../songs/thumbnail";
import { segment, segmentGroup } from "../../components/controls";
import { adminSongsQuery } from "./admin-songs-query";
import { adminActions, adminList, adminRow, adminThumbnail } from "../admin-rows";
import { RetryButton, StopButton } from "./job-buttons";
import { StageBadge } from "./stage-badge";
import { matchesFilter, songFilters, type SongFilter } from "./song-filters";

/** Every song with its stage and current job. The filter lives in the URL, so a reload keeps it. */
export const AdminSongList = ({ filter }: { filter: SongFilter }) => {
  const { t } = useTranslation();
  const songs = useQuery(adminSongsQuery);

  if (songs.isPending) return <p className="text-ink-muted">{t("admin.songs.loading")}</p>;
  if (songs.isError)
    return (
      <p role="alert" className="text-danger">
        {t("admin.songs.loadError")}
      </p>
    );

  const shown = songs.data.filter((song) => matchesFilter(song, filter));
  return (
    <>
      {/* Five filters don't fit a phone: the row scrolls sideways. */}
      <nav
        aria-label={t("admin.songs.filter")}
        className={`mb-4 w-fit max-w-full overflow-x-auto ${segmentGroup}`}
      >
        {songFilters.map((f) => (
          <Link
            key={f}
            to="/admin/songs"
            search={{ filter: f === "all" ? undefined : f }}
            // The filter prop marks the chosen filter; explicitUndefined stops the router from also marking
            // "All" (filter undefined matched ?filter=failed as a subset).
            aria-current={f === filter ? "page" : undefined}
            activeOptions={{ explicitUndefined: true }}
            className={`${segment} shrink-0 whitespace-nowrap`}
          >
            {t(`admin.songs.filters.${f}`)} (
            {songs.data.filter((song) => matchesFilter(song, f)).length})
          </Link>
        ))}
      </nav>
      {shown.length === 0 && <p>{t("admin.songs.none")}</p>}
      <ul className={adminList}>
        {shown.map((song) => (
          <li key={song.id} className={`py-3 ${adminRow}`}>
            <Thumbnail thumbnail={song.thumbnail} sizes="112px" className={adminThumbnail} />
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
            <div
              className={`flex flex-wrap items-center gap-x-4 gap-y-2 sm:justify-end ${adminActions}`}
            >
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
