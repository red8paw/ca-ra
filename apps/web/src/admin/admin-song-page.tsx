import { ApiError, isPipelineStep, type AdminSong, type PipelineStep } from "@ca-ra/supabase-api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { adminSongsQuery } from "./admin-songs-query";
import { LyricsSection } from "./lyrics-section";
import { PublishSection } from "./publish-section";
import { ReviewPlayer } from "./review-player";
import { refetchWhileActive } from "./refetch";
import { parseSongInfo } from "./song-info";
import { SongInfoForm } from "./song-info-form";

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
  const queryClient = useQueryClient();
  const jobs = useQuery({
    queryKey: ["admin", "jobs", song.id],
    queryFn: () => api.listJobs(song.id),
    refetchInterval: (query) =>
      refetchWhileActive(query.state.data?.map((job) => job.status) ?? []),
  });
  const retry = useMutation({
    mutationFn: (step: PipelineStep) => api.retryStep({ songId: song.id, step }),
    // On error too: a conflict means a job the page doesn't show yet.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["admin"] }),
  });
  const jobActive = retry.error instanceof ApiError && retry.error.code === "conflict";
  // No job is a stuck step too: the worker can stop between two steps.
  const step = isPipelineStep(song.stage) ? song.stage : null;
  const canRetry = step && (song.currentJob === null || song.currentJob.status === "failed");

  return (
    <section>
      <h2 className={heading}>{t("admin.song.jobs")}</h2>
      {canRetry && (
        <button
          type="button"
          onClick={() => retry.mutate(step)}
          disabled={retry.isPending}
          className="mb-3 rounded-lg bg-accent px-4 py-2 font-medium text-bg disabled:opacity-60"
        >
          {t("admin.song.retry", { step: t(`admin.stages.${step}`) })}
        </button>
      )}
      {retry.isError && (
        <p role="alert">{t(jobActive ? "admin.song.jobActive" : "admin.song.retryError")}</p>
      )}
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

  if (song.isPending) return <p className="text-ink-muted">{t("admin.song.loading")}</p>;
  if (song.isError) return <p role="alert">{t("admin.song.loadError")}</p>;
  if (!song.data) return <p role="alert">{t("admin.song.notFound")}</p>;

  return (
    <article className="space-y-8">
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
      <JobsSection song={song.data} />
    </article>
  );
};
