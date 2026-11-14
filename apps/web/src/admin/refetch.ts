import type { JobStatus } from "@ca-ra/supabase-api";

const pollMs = 5000;

/** While the worker has a job queued or running, ask again every 5 s to follow its progress. */
export const refetchWhileActive = (statuses: (JobStatus | undefined)[]) =>
  statuses.some((status) => status === "queued" || status === "running") ? pollMs : false;
