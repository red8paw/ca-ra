-- D48: only_song_id, as in claim_job, so the contract tests can make their own job stale and see it
-- failed (without it, the function never takes test rows). The worker leaves it null.
--
-- 2 hours is longer than any live job (download 10 + model 30 min + uploads), unless the worker's
-- computer sleeps during the job: a Mac's timers stop while it sleeps. Such a worker's late
-- complete_job is refused, but its upload has already replaced the song's files (D48).
drop function public.fail_stale_jobs();

create function public.fail_stale_jobs(only_song_id uuid default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  failed integer;
begin
  update public.jobs as j
  set status = 'failed', error = 'Timed out: the worker stopped during this job', finished_at = now()
  from public.songs as s
  where s.id = j.song_id
    and j.status = 'running'
    and j.started_at < now() - interval '2 hours'
    and case
      when only_song_id is null then not private.is_test_song(s)
      else j.song_id = only_song_id
    end;
  get diagnostics failed = row_count;
  return failed;
end;
$$;

revoke execute on function public.fail_stale_jobs(uuid) from public, anon, authenticated;
grant execute on function public.fail_stale_jobs(uuid) to service_role;
