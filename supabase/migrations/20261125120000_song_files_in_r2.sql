-- D81: song files are in the private R2 bucket now. A Pages Function signs the links with the same
-- rules (packages/backend-api/src/r2/files-handler.ts), so the Storage policies go.
drop policy "read files of songs the user can see" on storage.objects;
drop policy "admins add synced lyrics files" on storage.objects;

-- Postgres can't see R2: the app uploads the file first (supabase-api.ts), and this checks only that
-- the path is a timings file of this song, the name the Function gives it (D51).
create or replace function public.save_synced_lyrics(song_id uuid, synced_lyrics_path text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  stage text;
begin
  perform private.require_admin();
  select private.stage_of(s) into stage
  from public.songs as s where s.id = save_synced_lyrics.song_id for update;
  if not found then
    raise exception 'Song not found' using errcode = 'PT404';
  end if;
  if stage <> 'review' then
    raise exception 'Only songs in review' using errcode = 'PT409';
  end if;
  if save_synced_lyrics.synced_lyrics_path
    !~ ('^' || save_synced_lyrics.song_id::text || '/karaoke-[0-9]+\.json$') then
    raise exception 'Not a synced lyrics file of this song' using errcode = 'PT422';
  end if;
  update public.songs as s
  set synced_lyrics_path = save_synced_lyrics.synced_lyrics_path
  where s.id = save_synced_lyrics.song_id;
end;
$$;
