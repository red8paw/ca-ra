import { ApiError, type AdminSong } from "@ca-ra/supabase-api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { SectionHeading } from "../components/section-heading";
import { Thumbnail } from "../songs/thumbnail";
import { adminSongsQuery } from "./admin-songs-query";
import { RetryButton, StopButton } from "./job-buttons";
import { LyricsSection } from "./lyrics-section";
import { PublishButton } from "./publish-button";
import { refetchWhileActive } from "./refetch";
import { ReviewPlayer } from "./review-player";
import { parseSongInfo } from "./song-info";
import type { SongFilter } from "./song-filters";
import { SongInfoForm } from "./song-info-form";
import { StageBadge } from "./stage-badge";
import { TimingEditor } from "./timing-editor";

const SongInfoSection = ({ song }: { song: AdminSong }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const update = useMutation({
    mutationFn: (form: FormData) => api.updateSongInfo({ songId: song.id, ...parseSongInfo(form) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin"] }),
  });
  const invalid = update.error instanceof ApiError && update.error.code === "invalid_input";

  return (
    <section>
      <SectionHeading marker="pink">{t("admin.song.info")}</SectionHeading>
      <SongInfoForm
        defaultValues={song}
        submitLabel={t("admin.song.save")}
        pending={update.isPending}
        onSubmit={(form) => update.mutate(form)}
      />
      {/* <output> is a live region: always in the page, so screen readers announce the message. */}
      <output className="block text-success empty:hidden">
        {update.isSuccess && t("admin.song.saved")}
      </output>
      {update.isError && (
        <p role="alert" className="text-danger">
          {t(invalid ? "admin.songInfo.invalid" : "admin.song.saveError")}
        </p>
      )}
    </section>
  );
};

const JobsSection = ({ song }: { song: AdminSong }) => {
  const { t } = useTranslation();
  const headingId = useId();
  const jobs = useQuery({
    queryKey: ["admin", "jobs", song.id],
    queryFn: () => api.listJobs(song.id),
    refetchInterval: (query) =>
      refetchWhileActive(query.state.data?.map((job) => job.status) ?? []),
  });

  return (
    <section aria-labelledby={headingId}>
      <SectionHeading id={headingId} marker="teal">
        {t("admin.song.jobs")}
      </SectionHeading>
      {jobs.isError && (
        <p role="alert" className="text-danger">
          {t("admin.song.loadError")}
        </p>
      )}
      {jobs.data?.length === 0 && <p>{t("admin.song.noJobs")}</p>}
      <ol className="divide-y-2 divide-ink/10">
        {jobs.data?.map((job) => (
          <li key={job.id} className="py-2">
            {t(`admin.stages.${job.step}`)} · {t(`admin.jobStatuses.${job.status}`)}
            {job.error && <span className="block text-sm text-ink-muted">{job.error}</span>}
          </li>
        ))}
      </ol>
    </section>
  );
};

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
        <SongInfoSection song={song.data} />
        <LyricsSection song={song.data} />
      </div>
      <JobsSection song={song.data} />
      {showPlayer && <ReviewPlayer songId={song.data.id} />}
      <TimingEditor song={song.data} />
    </article>
  );
};
