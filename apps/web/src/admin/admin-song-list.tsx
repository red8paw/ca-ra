import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Thumbnail } from "../songs/thumbnail";
import { adminSongsQuery } from "./admin-songs-query";
import { RetryButton, StopButton } from "./job-buttons";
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
            // The router marks the link active on the path alone; the filter decides here.
            aria-current={f === filter ? "page" : undefined}
            className="rounded-full border border-line px-3 py-1 text-sm aria-[current=page]:bg-accent aria-[current=page]:text-bg"
          >
            {t(`admin.songs.filters.${f}`)} (
            {songs.data.filter((song) => matchesFilter(song, f)).length})
          </Link>
        ))}
      </nav>
      {shown.length === 0 && <p>{t("admin.songs.none")}</p>}
      <ul className="divide-y divide-line">
        {shown.map((song) => (
          <li key={song.id} className="flex gap-3 py-3">
            <Thumbnail thumbnail={song.thumbnail} sizes="96px" className="w-24" />
            <div className="min-w-0">
              <Link
                to="/admin/songs/$songId"
                params={{ songId: song.id }}
                className="block font-medium underline"
              >
                {song.title}
              </Link>
              <span className="block text-sm text-ink-muted">
                {song.artist} · {t(`admin.stages.${song.stage}`)}
                {song.currentJob && ` · ${t(`admin.jobStatuses.${song.currentJob.status}`)}`}
              </span>
              {song.currentJob?.error && (
                <span className="block text-sm">{song.currentJob.error}</span>
              )}
              <div className="mt-2 flex flex-wrap gap-2 empty:hidden">
                <RetryButton song={song} />
                <StopButton song={song} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
};
