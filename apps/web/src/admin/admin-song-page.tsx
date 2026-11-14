import { ApiError, type AdminSong } from "@ca-ra/supabase-api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { useDocumentTitle } from "../ui/use-document-title";
import { adminSongsQuery } from "./admin-songs-query";
import { RetryButton, StopButton } from "./job-buttons";
import { LyricsSection } from "./lyrics-section";
import { PublishSection } from "./publish-section";
import { refetchWhileActive } from "./refetch";
import { ReviewPlayer } from "./review-player";
import { parseSongInfo } from "./song-info";
import { SongInfoForm } from "./song-info-form";
import { TimingEditor } from "./timing-editor";

const heading = "mb-3 text-lg font-bold";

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
      <h2 className={heading}>{t("admin.song.info")}</h2>
      <SongInfoForm
        defaultValues={song}
        submitLabel={t("admin.song.save")}
        pending={update.isPending}
        onSubmit={(form) => update.mutate(form)}
      />
      {/* <output> is a live region: always in the page, so screen readers announce the message. */}
      <output className="block empty:hidden">{update.isSuccess && t("admin.song.saved")}</output>
      {update.isError && (
        <p role="alert">{t(invalid ? "admin.songInfo.invalid" : "admin.song.saveError")}</p>
      )}
    </section>
  );
};

const JobsSection = ({ song }: { song: AdminSong }) => {
  const { t } = useTranslation();
  const jobs = useQuery({
    queryKey: ["admin", "jobs", song.id],
    queryFn: () => api.listJobs(song.id),
    refetchInterval: (query) =>
      refetchWhileActive(query.state.data?.map((job) => job.status) ?? []),
  });

  return (
    <section>
      <h2 className={heading}>{t("admin.song.jobs")}</h2>
      <div className="mb-3 flex flex-wrap gap-2 empty:hidden">
        <RetryButton song={song} />
        <StopButton song={song} />
      </div>
      {jobs.isError && <p role="alert">{t("admin.song.loadError")}</p>}
      {jobs.data?.length === 0 && <p>{t("admin.song.noJobs")}</p>}
      <ol className="divide-y divide-line">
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

export const AdminSongPage = ({ songId }: { songId: string }) => {
  const { t } = useTranslation();
  const song = useQuery({
    ...adminSongsQuery,
    select: (songs) => songs.find((s) => s.id === songId),
  });
  useDocumentTitle(song.data?.title);

  if (song.isPending) return <p className="text-ink-muted">{t("admin.song.loading")}</p>;
  if (song.isError) return <p role="alert">{t("admin.song.loadError")}</p>;
  if (!song.data) return <p role="alert">{t("admin.song.notFound")}</p>;

  return (
    // Each section (info, lyrics, timings, jobs…) as a card, styled here so the sections stay plain.
    <article className="space-y-6 [&>section]:rounded-2xl [&>section]:border [&>section]:border-line [&>section]:bg-surface/40 [&>section]:p-5">
      <header>
        <h1 className="text-2xl font-bold">{song.data.title}</h1>
        <p className="text-ink-muted">
          {song.data.artist} · {t(`admin.stages.${song.data.stage}`)}
        </p>
      </header>
      {(song.data.stage === "review" || song.data.stage === "published") && (
        <ReviewPlayer songId={song.data.id} />
      )}
      <PublishSection song={song.data} />
      <SongInfoSection song={song.data} />
      <LyricsSection song={song.data} />
      <TimingEditor song={song.data} />
      <JobsSection song={song.data} />
    </article>
  );
};
