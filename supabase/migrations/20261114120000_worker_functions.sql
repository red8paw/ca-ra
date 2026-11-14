-- The worker's functions (D26, D35, D36, D48). Only the secret key (service_role) may call them.
-- One transaction each, like the admin actions. Errors use the same SQLSTATEs (initial schema).

-- Test rows share the project (D45, D46). A live worker must not take their jobs during a test run.
create function private.is_test_song(song public.songs)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select song.title like '[test]%' or song.title like '[e2e]%';
$$;

-- The oldest queued job, now running, with its song. null when there is none.
-- only_song_id: the contract tests claim their own song's job; the worker leaves it null.
create function public.claim_job(only_song_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  claimed public.jobs;
begin
  select job.* into claimed
  from public.jobs as job
  join public.songs as song on song.id = job.song_id
  where job.status = 'queued'
    and case
      when only_song_id is null then not private.is_test_song(song)
      else job.song_id = only_song_id
    end
  order by job.created_at
  limit 1
  for update of job skip locked;
  if not found then
    return null;
  end if;

  update public.jobs as job set status = 'running', started_at = now() where job.id = claimed.id;

  return (
    select jsonb_build_object('job_id', claimed.id, 'step', claimed.step, 'song', to_jsonb(song))
    from public.songs as song
    where song.id = claimed.song_id
  );
end;
$$;

-- Saves the step's outputs, then queues the next missing step (D35).
create function public.complete_job(
  job_id uuid,
  duration_seconds integer default null,
  original_audio_path text default null,
  instrumental_path text default null,
  vocals_path text default null,
  lyrics text default null,
  synced_lyrics_path text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  job public.jobs;
  song public.songs;
  next_step text;
  lyrics_trimmed text := regexp_replace(complete_job.lyrics, '^\s+|\s+$', '', 'g');
begin
  select * into job from public.jobs as j where j.id = complete_job.job_id for update;
  if not found then
    raise exception 'Job not found' using errcode = 'PT404';
  end if;
  if job.status <> 'running' then
    raise exception 'The job is %, not running', job.status using errcode = 'PT409';
  end if;

  if job.step = 'audio' then
    if complete_job.duration_seconds is null or complete_job.original_audio_path is null
      or complete_job.instrumental_path is null or complete_job.vocals_path is null then
      raise exception 'The audio step needs the duration and the three files' using errcode = 'PT422';
    end if;
    update public.songs as s
    set duration_seconds = complete_job.duration_seconds,
      original_audio_path = complete_job.original_audio_path,
      instrumental_path = complete_job.instrumental_path,
      vocals_path = complete_job.vocals_path
    where s.id = job.song_id
    returning * into song;
  elsif job.step = 'lyrics' then
    if coalesce(lyrics_trimmed, '') = '' then
      raise exception 'Lyrics are empty' using errcode = 'PT422';
    end if;
    -- New lyrics clear the synced lyrics, as in save_lyrics (D35).
    update public.songs as s
    set lyrics = lyrics_trimmed, synced_lyrics_path = null
    where s.id = job.song_id
    returning * into song;
  else
    if complete_job.synced_lyrics_path is null then
      raise exception 'The alignment step needs the synced lyrics file' using errcode = 'PT422';
    end if;
    update public.songs as s
    set synced_lyrics_path = complete_job.synced_lyrics_path
    where s.id = job.song_id
    returning * into song;
  end if;

  -- First, so the next job passes jobs_one_active_per_song_idx.
  update public.jobs as j set status = 'succeeded', finished_at = now() where j.id = job.id;

  next_step := private.stage_of(song);
  if next_step in ('audio', 'lyrics', 'alignment') and next_step <> job.step then
    insert into public.jobs (song_id, step) values (song.id, next_step);
  end if;
end;
$$;

create function public.fail_job(job_id uuid, error text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.jobs as j
  set status = 'failed', error = left(fail_job.error, 2000), finished_at = now()
  where j.id = fail_job.job_id and j.status = 'running';
  if not found then
    if exists (select 1 from public.jobs as j where j.id = fail_job.job_id) then
      raise exception 'The job is not running' using errcode = 'PT409';
    end if;
    raise exception 'Job not found' using errcode = 'PT404';
  end if;
end;
$$;

-- A job running for over an hour lost its worker (killed, or the PC went off). The worker's
-- time limits are shorter (worker.py), so a live job is never failed here. Returns how many.
create function public.fail_stale_jobs()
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
    and j.started_at < now() - interval '1 hour'
    and not private.is_test_song(s);
  get diagnostics failed = row_count;
  return failed;
end;
$$;

revoke execute on function private.is_test_song(public.songs) from public, anon, authenticated;
revoke execute on function
  public.claim_job(uuid),
  public.complete_job(uuid, integer, text, text, text, text, text),
  public.fail_job(uuid, text),
  public.fail_stale_jobs()
  from public, anon, authenticated;
grant execute on function
  public.claim_job(uuid),
  public.complete_job(uuid, integer, text, text, text, text, text),
  public.fail_job(uuid, text),
  public.fail_stale_jobs()
  to service_role;
