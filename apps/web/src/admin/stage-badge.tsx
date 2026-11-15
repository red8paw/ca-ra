import type { AdminSong } from "@ca-ra/supabase-api";
import { useTranslation } from "react-i18next";

/** Colour for the eye; the text next to it says the same in words. */
const dotColor = (song: AdminSong) => {
  const status = song.currentJob?.status;
  if (status === "failed") return "bg-danger";
  if (status === "queued" || status === "running") return "bg-accent motion-safe:animate-pulse";
  return song.stage === "published" ? "bg-success" : "bg-accent";
};

/**
 * The song's stage as a pill with a coloured dot, and its current job's status when `job` is set. The text
 * stays in `ink` (a coloured text on a tinted pill misses 4.5:1 in the light theme).
 */
export const StageBadge = ({ song, job = false }: { song: AdminSong; job?: boolean }) => {
  const { t } = useTranslation();
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-ink/5 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap">
      <span aria-hidden className={`size-2 shrink-0 rounded-full ${dotColor(song)}`} />
      {t(`admin.stages.${song.stage}`)}
      {job && song.currentJob && ` · ${t(`admin.jobStatuses.${song.currentJob.status}`)}`}
    </span>
  );
};
