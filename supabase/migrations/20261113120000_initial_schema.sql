-- The whole backend (D06b): tables, RLS, views and actions. Rules: D31, D35, D36, D10.
-- The fake in packages/supabase-api/src/fake mirrors this file.
--
-- Errors: actions raise SQLSTATE PT403 / PT404 / PT409 / PT422; PostgREST answers with that HTTP
-- status, and the Api maps it to an ApiError code. Constraint violations: 23505 → conflict,
-- 23514 → invalid_input.

create schema private;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'user' check (role in ('user', 'admin'))
);

create table public.songs (
  id uuid primary key default gen_random_uuid(),
  youtube_video_id text not null unique check (youtube_video_id ~ '^[A-Za-z0-9_-]{11}$'),
  title text not null check (title <> ''),
  artist text not null check (artist <> ''),
  language text not null check (language in ('en', 'vi')),
  duration_seconds integer check (duration_seconds > 0),
  original_audio_path text,
  instrumental_path text,
  vocals_path text,
  lyrics text,
  synced_lyrics_path text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Users only see published songs, so every field of a published song is present (D35).
  constraint published_song_is_complete check (
    published_at is null or (
      duration_seconds is not null
      and original_audio_path is not null
      and instrumental_path is not null
      and vocals_path is not null
      and lyrics is not null
      and synced_lyrics_path is not null
    )
  )
);

-- A log row: "user X wants video Y" (D35). No status.
create table public.song_requests (
  id uuid primary key default gen_random_uuid(),
  youtube_video_id text not null check (youtube_video_id ~ '^[A-Za-z0-9_-]{11}$'),
  requested_by uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  -- Also the index for the foreign key: requested_by comes first.
  unique (requested_by, youtube_video_id)
);

create index song_requests_youtube_video_id_idx on public.song_requests (youtube_video_id);

-- A retry is a new row, so every past error stays visible (D35).
create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references public.songs (id) on delete cascade,
  step text not null check (step in ('audio', 'lyrics', 'alignment')),
  status text not null default 'queued' check (status in ('queued', 'running', 'succeeded', 'failed')),
  error text,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);

create index jobs_song_id_created_at_idx on public.jobs (song_id, created_at);

-- At most one queued or running job per song: a second one is a unique violation (conflict).
create unique index jobs_one_active_per_song_idx on public.jobs (song_id)
  where status in ('queued', 'running');

create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger songs_set_updated_at
  before update on public.songs
  for each row execute function private.set_updated_at();

-- Every new auth user gets a profile with the role 'user'. Admins are promoted by hand in SQL.
create function private.create_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.create_profile();

-- ---------------------------------------------------------------------------
-- Helpers (schema `private` is not exposed by the API)
-- ---------------------------------------------------------------------------

-- security definer: reads profiles without going through their RLS (no policy recursion).
create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'
  );
$$;

create function private.require_admin()
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Admins only' using errcode = 'PT403';
  end if;
end;
$$;

-- The first step whose output is missing; else review, or published (D35). Never stored.
create function private.stage_of(song public.songs)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when song.published_at is not null then 'published'
    when song.duration_seconds is null
      or song.original_audio_path is null
      or song.instrumental_path is null
      or song.vocals_path is null then 'audio'
    when song.lyrics is null then 'lyrics'
    when song.synced_lyrics_path is null then 'alignment'
    else 'review'
  end;
$$;

-- Policies run as the caller, so `authenticated` needs these. Signed-out users get nothing.
grant usage on schema private to authenticated;
revoke execute on all functions in schema private from public, anon;
grant execute on function private.is_admin(), private.require_admin(), private.stage_of(public.songs)
  to authenticated;

-- ---------------------------------------------------------------------------
-- Privileges and RLS
-- ---------------------------------------------------------------------------

-- Supabase grants everything on new tables to anon and authenticated. Take it back: clients read,
-- and they write only song requests. Admin writes go through the functions below.
revoke all on public.profiles, public.songs, public.song_requests, public.jobs
  from anon, authenticated;
grant select on public.profiles, public.songs, public.jobs to authenticated;
grant select, insert on public.song_requests to authenticated;

alter table public.profiles enable row level security;
alter table public.songs enable row level security;
alter table public.song_requests enable row level security;
alter table public.jobs enable row level security;

create policy "users read their own profile"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy "users read published songs; admins read all"
  on public.songs for select to authenticated
  using (published_at is not null or (select private.is_admin()));

create policy "users read their own requests; admins read all"
  on public.song_requests for select to authenticated
  using (requested_by = (select auth.uid()) or (select private.is_admin()));

create policy "users request songs as themselves"
  on public.song_requests for insert to authenticated
  with check (requested_by = (select auth.uid()));

create policy "admins read jobs"
  on public.jobs for select to authenticated
  using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- Admin read models (D36): security_invoker, so the RLS above still applies.
-- A plain view runs as its owner and would skip RLS.
-- ---------------------------------------------------------------------------

create view public.admin_songs with (security_invoker = true) as
select
  song.id,
  song.youtube_video_id,
  song.title,
  song.artist,
  song.language,
  song.duration_seconds,
  song.published_at,
  song.created_at,
  song.updated_at,
  stage.stage,
  current_job.status as current_job_status,
  current_job.error as current_job_error
from public.songs as song
cross join lateral (select private.stage_of(song) as stage) as stage
-- The latest job of the current step; none for review and published.
left join lateral (
  select job.status, job.error
  from public.jobs as job
  where job.song_id = song.id and job.step = stage.stage
  order by job.created_at desc
  limit 1
) as current_job on true
where (select private.is_admin());

-- Requests grouped by video, without videos that already have a song.
create view public.admin_open_requests with (security_invoker = true) as
select
  request.youtube_video_id,
  count(*)::integer as request_count,
  min(request.created_at) as first_requested_at,
  max(request.created_at) as last_requested_at
from public.song_requests as request
where
  not exists (select 1 from public.songs as song where song.youtube_video_id = request.youtube_video_id)
  and (select private.is_admin())
group by request.youtube_video_id;

revoke all on public.admin_songs, public.admin_open_requests from anon, authenticated;
grant select on public.admin_songs, public.admin_open_requests to authenticated;

-- ---------------------------------------------------------------------------
-- Admin actions (D36): one transaction each, called through RPC.
-- security definer, because clients can't write the tables; each checks the admin first.
-- ---------------------------------------------------------------------------

create function public.approve_request(youtube_video_id text, title text, artist text, language text)
returns public.admin_songs
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_song_id uuid;
begin
  perform private.require_admin();
  if not exists (
    select 1 from public.song_requests as request
    where request.youtube_video_id = approve_request.youtube_video_id
  ) then
    raise exception 'No request for this video' using errcode = 'PT404';
  end if;

  -- A video that already has a song fails on songs.youtube_video_id unique (23505).
  insert into public.songs (youtube_video_id, title, artist, language)
  values (approve_request.youtube_video_id, approve_request.title, approve_request.artist,
          approve_request.language)
  returning id into new_song_id;

  insert into public.jobs (song_id, step) values (new_song_id, 'audio');

  return (select admin_song from public.admin_songs as admin_song where admin_song.id = new_song_id);
end;
$$;

create function public.update_song_info(song_id uuid, title text, artist text, language text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  update public.songs as song
  set title = update_song_info.title, artist = update_song_info.artist, language = update_song_info.language
  where song.id = update_song_info.song_id;
  if not found then
    raise exception 'Song not found' using errcode = 'PT404';
  end if;
end;
$$;

-- Synced lyrics are made from the lyrics text, so new text clears them (D35).
create function public.save_lyrics(song_id uuid, lyrics text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  song public.songs;
  text_trimmed text := regexp_replace(save_lyrics.lyrics, '^\s+|\s+$', '', 'g');
begin
  perform private.require_admin();
  select * into song from public.songs as s where s.id = save_lyrics.song_id for update;
  if not found then
    raise exception 'Song not found' using errcode = 'PT404';
  end if;
  if song.published_at is not null then
    raise exception 'Unpublish the song before editing its lyrics' using errcode = 'PT409';
  end if;
  if text_trimmed = '' then
    raise exception 'Lyrics are empty' using errcode = 'PT422';
  end if;

  update public.songs as s
  set lyrics = text_trimmed, synced_lyrics_path = null
  where s.id = song.id
  returning * into song;

  if private.stage_of(song) = 'alignment' then
    insert into public.jobs (song_id, step) values (song.id, 'alignment');
  end if;
end;
$$;

create function public.retry_step(song_id uuid, step text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  stage text;
begin
  perform private.require_admin();
  select private.stage_of(s) into stage from public.songs as s where s.id = retry_step.song_id;
  if not found then
    raise exception 'Song not found' using errcode = 'PT404';
  end if;
  if stage is distinct from retry_step.step then
    raise exception 'The song is at the % stage, not %', stage, retry_step.step using errcode = 'PT409';
  end if;
  -- A queued or running job fails on jobs_one_active_per_song_idx (23505).
  insert into public.jobs (song_id, step) values (retry_step.song_id, retry_step.step);
end;
$$;

create function public.publish_song(song_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  stage text;
begin
  perform private.require_admin();
  select private.stage_of(s) into stage from public.songs as s where s.id = publish_song.song_id for update;
  if not found then
    raise exception 'Song not found' using errcode = 'PT404';
  end if;
  if stage <> 'review' then
    raise exception 'Only songs in review' using errcode = 'PT409';
  end if;
  update public.songs as s set published_at = now() where s.id = publish_song.song_id;
end;
$$;

create function public.unpublish_song(song_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  update public.songs as s set published_at = null
  where s.id = unpublish_song.song_id and s.published_at is not null;
  if not found then
    if exists (select 1 from public.songs as s where s.id = unpublish_song.song_id) then
      raise exception 'Song is not published' using errcode = 'PT409';
    end if;
    raise exception 'Song not found' using errcode = 'PT404';
  end if;
end;
$$;

-- Functions get EXECUTE for PUBLIC by default: only signed-in users may call these.
revoke execute on function
  public.approve_request(text, text, text, text),
  public.update_song_info(uuid, text, text, text),
  public.save_lyrics(uuid, text),
  public.retry_step(uuid, text),
  public.publish_song(uuid),
  public.unpublish_song(uuid)
  from public, anon;
grant execute on function
  public.approve_request(text, text, text, text),
  public.update_song_info(uuid, text, text, text),
  public.save_lyrics(uuid, text),
  public.retry_step(uuid, text),
  public.publish_song(uuid),
  public.unpublish_song(uuid)
  to authenticated;

-- ---------------------------------------------------------------------------
-- Storage (D10): a private bucket; files at songs/<song id>/<file>. The worker uploads with the
-- service-role key, which skips RLS.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('songs', 'songs', false, 20 * 1024 * 1024, array['audio/mpeg', 'application/json']);

-- Signing a URL needs select. The subquery runs under the songs RLS above, so it finds published
-- songs for users and every song for admins: one rule, written once.
create policy "read files of songs the user can see"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'songs'
    and exists (
      select 1 from public.songs as song
      where song.id::text = (storage.foldername(objects.name))[1]
    )
  );
