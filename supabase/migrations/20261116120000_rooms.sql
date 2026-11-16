-- D62: karaoke rooms. The host plays the queue; every member adds songs (D46 rule 21).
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
  song_id uuid not null references public.songs (id) on delete cascade,
  added_by uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- One per foreign key (D36). The queue's index also gives its order.
create index rooms_host_id_idx on public.rooms (host_id);
create index room_members_user_id_idx on public.room_members (user_id);
create index queue_items_room_id_created_at_idx on public.queue_items (room_id, created_at);
create index queue_items_song_id_idx on public.queue_items (song_id);
create index queue_items_added_by_idx on public.queue_items (added_by);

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

grant execute on function private.is_room_member(uuid), private.is_room_host(uuid) to authenticated;

-- Clients read rooms and the queue, add and remove queue items; rooms and members come from the functions.
revoke all on public.rooms, public.room_members, public.queue_items from anon, authenticated;
grant select on public.rooms to authenticated;
grant select, delete on public.queue_items to authenticated;
-- Only the room and the song: the database sets created_at, which is the queue's order. A client that could
-- set it would put its song first and cut off the one playing.
grant insert (room_id, song_id) on public.queue_items to authenticated;
-- The contract tests' secret key (see 20261113170000_service_role_grants.sql).
grant select, insert, update, delete on public.rooms, public.room_members, public.queue_items
  to service_role;

alter table public.rooms enable row level security;
alter table public.room_members enable row level security;
alter table public.queue_items enable row level security;

create policy "members read their rooms"
  on public.rooms for select to authenticated
  using ((select private.is_room_member(id)));

create policy "members read the queue"
  on public.queue_items for select to authenticated
  using ((select private.is_room_member(room_id)));

-- A published song, not only one the songs policy shows: the admin sees songs in review too.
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

-- The room and its host's membership, in one transaction (D36).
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

revoke execute on function public.create_room(), public.join_room(uuid) from public, anon;
grant execute on function public.create_room(), public.join_room(uuid) to authenticated;
