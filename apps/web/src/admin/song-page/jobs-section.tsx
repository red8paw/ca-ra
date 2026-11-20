import type { AdminSong } from "@ca-ra/supabase-api";
import { useQuery } from "@tanstack/react-query";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../../api/api";
import { SectionHeading } from "../../components/section-heading";
import { refetchWhileActive } from "../songs/refetch";

export const JobsSection = ({ song }: { song: AdminSong }) => {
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
