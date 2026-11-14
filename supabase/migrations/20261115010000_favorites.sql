-- D53: a user's starred songs. One row per user and song; private to that user (D46 rule 20).
create table public.favorites (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  song_id uuid not null references public.songs (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, song_id)
);

-- The primary key covers lookups by user; this one covers the cascade when a song is deleted.
create index favorites_song_id_idx on public.favorites (song_id);

revoke all on public.favorites from anon, authenticated;
grant select, insert, delete on public.favorites to authenticated;
-- The contract tests' secret key (see 20261113170000_service_role_grants.sql).
grant select, insert, update, delete on public.favorites to service_role;

alter table public.favorites enable row level security;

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
