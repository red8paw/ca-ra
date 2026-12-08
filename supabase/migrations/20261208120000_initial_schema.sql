-- The whole backend (D06b): tables, RLS and actions. Rules: D46. Songs come from the library pipeline (D83).
-- The fake in packages/backend-api/src/fake mirrors this file.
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

-- One row per song the pipeline finished (D83): every file is on the NAS before the row is written,
-- so every column is required. The id is the ISRC, and also the song's folder on the NAS (D10).
create table public.songs (
  id text primary key check (id ~ '^[A-Z]{2}[A-Z0-9]{3}[0-9]{7}$'),
  title text not null check (title <> ''),
  artist text not null check (artist <> ''),
  language text not null check (language in ('en', 'vi')),
  duration_seconds integer not null check (duration_seconds > 0),
  -- The text the timings were made from: an admin edits it here, then aligns again.
  lyrics text not null check (lyrics <> ''),
  original_audio_path text not null,
  instrumental_path text not null,
  vocals_path text not null,
  synced_lyrics_path text not null,
  cover_path text not null,
  -- null: hidden from users (an admin unpublishes a song). A new song is published.
  published_at timestamptz default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Users list published songs, newest last.
create index songs_published_at_idx on public.songs (published_at) where published_at is not null;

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

-- Users who signed up before this schema keep their accounts.
insert into public.profiles (id) select id from auth.users on conflict do nothing;

-- D53: a user's starred songs. One row per user and song; private to that user (D46 rule 10).
create table public.favorites (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  song_id text not null references public.songs (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, song_id)
);

-- D62: karaoke rooms. The host plays the queue; every member adds songs (D46 rule 11).
create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.room_members (
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

-- The songs not sung yet; the oldest is the one singing now.
create table public.queue_items (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  song_id text not null references public.songs (id) on delete cascade,
  added_by uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  -- D74: a song is in the queue once; two phones adding it at once get one row (23505 → conflict).
  unique (room_id, song_id)
);

-- One per foreign key (D36). The queue's index also gives its order.
create index favorites_song_id_idx on public.favorites (song_id);
create index rooms_host_id_idx on public.rooms (host_id);
create index room_members_user_id_idx on public.room_members (user_id);
create index queue_items_room_id_created_at_idx on public.queue_items (room_id, created_at);
create index queue_items_song_id_idx on public.queue_items (song_id);
create index queue_items_added_by_idx on public.queue_items (added_by);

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

-- security definer: reads the membership without going through RLS (no policy recursion).
create function private.is_room_member(room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.room_members as member
    where member.room_id = is_room_member.room_id and member.user_id = (select auth.uid())
  );
$$;

create function private.is_room_host(room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.rooms as room
    where room.id = is_room_host.room_id and room.host_id = (select auth.uid())
  );
$$;

-- Policies run as the caller, so `authenticated` needs these. Signed-out users get nothing.
grant usage on schema private to authenticated;
revoke execute on all functions in schema private from public, anon;
grant execute on function private.is_admin(), private.is_room_member(uuid), private.is_room_host(uuid)
  to authenticated;

-- ---------------------------------------------------------------------------
-- Privileges and RLS
-- ---------------------------------------------------------------------------

-- Supabase grants everything on new tables to anon and authenticated. Take it back: clients read,
-- star songs and add to a queue. Rooms and members come from the functions below.
revoke all on public.profiles, public.songs, public.favorites, public.rooms, public.room_members,
  public.queue_items from anon, authenticated;
grant select on public.profiles, public.songs, public.rooms to authenticated;
grant select, insert, delete on public.favorites to authenticated;
grant select, delete on public.queue_items to authenticated;
-- Only the room and the song: the database sets created_at, which is the queue's order. A client that could
-- set it would put its song first and cut off the one playing.
grant insert (room_id, song_id) on public.queue_items to authenticated;

-- This project gives new tables no grants, not even to service_role (the secret key). The secret key is
-- for trusted code outside the browser: the library pipeline (D83) and the contract tests (D46).
-- It skips RLS; it still needs the grants.
grant select, insert, update, delete on public.profiles, public.songs, public.favorites, public.rooms,
  public.room_members, public.queue_items to service_role;

alter table public.profiles enable row level security;
alter table public.songs enable row level security;
alter table public.favorites enable row level security;
alter table public.rooms enable row level security;
alter table public.room_members enable row level security;
alter table public.queue_items enable row level security;

create policy "users read their own profile"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

-- The files Function asks the same question with the user's token (D81), so it follows this rule too.
create policy "users read published songs; admins read all"
  on public.songs for select to authenticated
  using (published_at is not null or (select private.is_admin()));

create policy "users read their own favorites"
  on public.favorites for select to authenticated
  using (user_id = (select auth.uid()));

-- The songs policy decides what a user can see, so a user can only star a song they can see.
create policy "users star songs they can see, as themselves"
  on public.favorites for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.songs as song where song.id = song_id)
  );

create policy "users remove their own favorites"
  on public.favorites for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "members read their rooms"
  on public.rooms for select to authenticated
  using ((select private.is_room_member(id)));

create policy "members read the queue"
  on public.queue_items for select to authenticated
  using ((select private.is_room_member(room_id)));

-- A published song, not only one the songs policy shows: the admin sees unpublished songs too.
create policy "members add published songs, as themselves"
  on public.queue_items for insert to authenticated
  with check (
    added_by = (select auth.uid())
    and (select private.is_room_member(room_id))
    and exists (
      select 1 from public.songs as song where song.id = song_id and song.published_at is not null
    )
  );

create policy "the host removes songs"
  on public.queue_items for delete to authenticated
  using ((select private.is_room_host(room_id)));

-- ---------------------------------------------------------------------------
-- Room actions (D36): one transaction each, called through RPC.
-- ---------------------------------------------------------------------------

-- The room and its host's membership.
create function public.create_room()
returns public.rooms
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_room public.rooms;
begin
  insert into public.rooms (host_id) values ((select auth.uid())) returning * into new_room;
  insert into public.room_members (room_id, user_id) values (new_room.id, new_room.host_id);
  return new_room;
end;
$$;

-- security definer: a user can't see a room before they join it. The link (a random uuid) is the invitation.
create function public.join_room(room_id uuid)
returns public.rooms
language plpgsql
security definer
set search_path = ''
as $$
declare
  joined public.rooms;
begin
  select * into joined from public.rooms as room where room.id = join_room.room_id;
  if not found then
    raise exception 'Room not found' using errcode = 'PT404';
  end if;
  insert into public.room_members (room_id, user_id)
  values (joined.id, (select auth.uid()))
  on conflict do nothing;
  return joined;
end;
$$;

-- Functions get EXECUTE for PUBLIC by default: only signed-in users may call these.
revoke execute on function public.create_room(), public.join_room(uuid) from public, anon;
grant execute on function public.create_room(), public.join_room(uuid) to authenticated;
