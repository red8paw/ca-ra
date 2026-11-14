-- The admin stops a song's queued or running job (D49): it fails, so Retry works at once, without
-- waiting 2 hours for fail_stale_jobs. A worker still running it gets PT409 on complete_job.
create function public.stop_job(song_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  update public.jobs as j
  set status = 'failed', error = 'Stopped by an admin', finished_at = now()
  where j.song_id = stop_job.song_id and j.status in ('queued', 'running');
  if not found then
    if exists (select 1 from public.songs as s where s.id = stop_job.song_id) then
      raise exception 'No job is queued or running' using errcode = 'PT409';
    end if;
    raise exception 'Song not found' using errcode = 'PT404';
  end if;
end;
$$;

revoke execute on function public.stop_job(uuid) from public, anon;
grant execute on function public.stop_job(uuid) to authenticated;
