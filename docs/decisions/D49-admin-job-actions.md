# D49: Admin song list: filters in the URL, retry and stop from the list

- **Status:** accepted (Claude's recommendation; Sam asked for "easier to mark fail or retry job, filter by fail
  job") · 2026-11-14
- **Tags:** admin, worker, supabase, frontend
- **Code:** `apps/web/src/admin/song-filters.ts`, `apps/web/src/admin/job-buttons.tsx`,
  `apps/web/src/admin/admin-song-list.tsx`, `apps/web/src/routes/admin/songs/index.tsx`,
  `supabase/migrations/20261114180000_stop_job.sql`
- **Related:** D35, D36, D46 (rule 13), D48

## Decision

1. **Filters:** All, Failed (the current job failed), In progress (queued or running), Review, Published. Each
   shows its count. The filter is in the URL (`/admin/songs?filter=failed`), checked with zod like the search
   query: an unknown value shows every song.
2. **Retry and Stop** are one component each (`job-buttons.tsx`), on the song list and the song page.
3. **Stop** (`stop_job(song_id)`, admin only) fails the song's queued or running job with "Stopped by an admin",
   so Retry works at once. No active job → `conflict`.

## Why

The admin works through failed songs one after the other; the list is where they are. Before, a job whose worker
was lost stayed `running` for 2 hours (D48) and could not be retried. Filtering in the browser: the list is
already loaded, and it is small (hundreds of songs).

## Rejected

- Filtering in SQL: one more query shape for a list that fits in memory.
- Asking for confirmation before Stop: the job can be retried with one click.

## Consequences

- A worker that is still running a stopped job finishes the model, then `complete_job` is refused (`PT409`) and the
  worker goes on. Its upload has already replaced the song's files, as in D48's sleeping-worker case.
- Retry and Stop buttons in the list have the same name on every row; a screen reader user hears them inside the
  song's list item.
