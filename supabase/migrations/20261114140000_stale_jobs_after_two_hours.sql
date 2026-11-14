-- D48: the model time limit went from 20 to 30 min (Sam), so an audio job can run ~55 min
-- (download 10 + demucs 30 + uploads). Stale after 2 hours keeps a clear margin.
create or replace function public.fail_stale_jobs()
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
    and not private.is_test_song(s);
  get diagnostics failed = row_count;
  return failed;
end;
$$;
