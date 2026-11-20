import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Thumbnail } from "../../songs/thumbnail";
import { adminSongsQuery } from "../songs/admin-songs-query";
import { InfoSection } from "./info-section";
import { JobsSection } from "./jobs-section";
import { RetryButton, StopButton } from "../songs/job-buttons";
import { LyricsSection } from "./lyrics-section";
import { PublishButton } from "./publish-button";
import { ReviewPlayer } from "./review-player";
import type { SongFilter } from "../songs/song-filters";
import { StageBadge } from "../songs/stage-badge";
import { TimingEditor } from "./timing-editor";

/** `listFilter`: the song list's filter the admin came from, for the back link. */
export const AdminSongPage = ({
  songId,
  listFilter,
}: {
  songId: string;
  listFilter?: SongFilter;
}) => {
  const { t } = useTranslation();
  const song = useQuery({
    ...adminSongsQuery,
    select: (songs) => songs.find((s) => s.id === songId),
  });

  if (song.isPending) return <p className="text-ink-muted">{t("admin.song.loading")}</p>;
  if (song.isError)
    return (
      <p role="alert" className="text-danger">
        {t("admin.song.loadError")}
      </p>
    );
  if (!song.data)
    return (
      <p role="alert" className="text-danger">
        {t("admin.song.notFound")}
      </p>
    );

  const showPlayer = song.data.stage === "review" || song.data.stage === "published";
  return (
    // Each section (info, lyrics, timings, jobs…) is a card (controls.ts), styled here so the sections stay plain.
    // D77: the status and actions in the header; the edits side by side; then the jobs, the player and the timings.
    <article className="space-y-6 [&_h2]:mb-4 [&_section]:border-2 [&_section]:border-ink [&_section]:bg-surface [&_section]:p-5 [&_section]:shadow-hard">
      <div>
        <Link
          to="/admin/songs"
          search={{ filter: listFilter }}
          className="mb-4 inline-flex items-center gap-1 text-sm text-ink-muted hover:text-ink"
        >
          <span aria-hidden>←</span> {t("admin.songs.title")}
        </Link>
        {/* Like a list row: on phones the actions go under the title, so a long title keeps its width. */}
        <header className="grid grid-cols-[8rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 sm:grid-cols-[8rem_minmax(0,1fr)_auto]">
          <Thumbnail
            thumbnail={song.data.thumbnail}
            sizes="128px"
            className="w-32 border-2 border-ink"
          />
          <div className="min-w-0">
            <h1 className="text-2xl font-black tracking-tight break-words sm:text-3xl">
              {song.data.title}
            </h1>
            <p className="mb-2 truncate text-ink-muted">{song.data.artist}</p>
            <StageBadge song={song.data} job />
          </div>
          <div className="flex flex-wrap items-center gap-2 empty:hidden max-sm:col-span-2">
            <PublishButton song={song.data} />
            <RetryButton song={song.data} />
            <StopButton song={song.data} />
          </div>
        </header>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <InfoSection song={song.data} />
        <LyricsSection song={song.data} />
      </div>
      <JobsSection song={song.data} />
      {showPlayer && <ReviewPlayer songId={song.data.id} />}
      <TimingEditor song={song.data} />
    </article>
  );
};
