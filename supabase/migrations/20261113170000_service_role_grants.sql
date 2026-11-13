-- This project gives new tables no read/write grants, not even to service_role (the secret key).
-- The secret key is for trusted code only, outside the browser: the contract tests (D46) and the
-- worker (D35). It skips RLS; it still needs the grants.
grant select, insert, update, delete
  on public.profiles, public.songs, public.song_requests, public.jobs
  to service_role;
