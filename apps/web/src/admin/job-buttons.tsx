import { ApiError, isPipelineStep, type AdminSong, type PipelineStep } from "@ca-ra/supabase-api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { primaryButton } from "../ui/controls";

// The song list and the song page show the same buttons for the song's current job (D49).

const isConflict = (error: Error | null) => error instanceof ApiError && error.code === "conflict";

/** Queues the current step again when its job failed, or when it has none (the worker stopped between two steps). */
export const RetryButton = ({ song }: { song: AdminSong }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const retry = useMutation({
    mutationFn: (step: PipelineStep) => api.retryStep({ songId: song.id, step }),
    // On error too: a conflict means a job the page doesn't show yet.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["admin"] }),
  });
  const step = isPipelineStep(song.stage) ? song.stage : null;
  const canRetry = step && (song.currentJob === null || song.currentJob.status === "failed");

  return (
    <>
      {canRetry && (
        <button
          type="button"
          onClick={() => retry.mutate(step)}
          disabled={retry.isPending}
          className={primaryButton}
        >
          {t("admin.song.retry", { step: t(`admin.stages.${step}`) })}
        </button>
      )}
      {retry.isError && (
        <p role="alert" className="text-sm text-danger">
          {t(isConflict(retry.error) ? "admin.song.jobActive" : "admin.song.retryError")}
        </p>
      )}
    </>
  );
};

/** Fails a queued or running job, e.g. one the worker lost, so it can be retried at once. */
export const StopButton = ({ song }: { song: AdminSong }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const stop = useMutation({
    mutationFn: () => api.stopJob(song.id),
    // On error too: a conflict means the job just finished.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["admin"] }),
  });
  const status = song.currentJob?.status;

  return (
    <>
      {(status === "queued" || status === "running") && (
        <button
          type="button"
          onClick={() => stop.mutate()}
          disabled={stop.isPending}
          className="rounded-full border border-line px-3.5 py-1.5 text-sm font-medium transition-colors hover:bg-ink/10 disabled:opacity-60"
        >
          {t("admin.song.stop")}
        </button>
      )}
      {stop.isError && (
        <p role="alert" className="text-sm text-danger">
          {t(isConflict(stop.error) ? "admin.song.jobFinished" : "admin.song.stopError")}
        </p>
      )}
    </>
  );
};
