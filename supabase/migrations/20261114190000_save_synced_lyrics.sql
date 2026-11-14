-- The admin fixes word timings (D07, D29, D51): the app uploads a new file
-- songs/<song id>/karaoke-<time>.json, then save_synced_lyrics points the song to it.

-- Insert only, and only new karaoke-*.json files in an existing song's folder: an admin can't
-- overwrite or delete a file, so the audio and older timings stay as the worker made them.
create policy "admins add synced lyrics files"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'songs'
    and (select private.is_admin())
    and storage.filename(name) like 'karaoke-%.json'
    and exists (
      select 1 from public.songs as song
      where song.id::text = (storage.foldername(objects.name))[1]
    )
  );

-- Only in review, like the lyrics (D35): a published song is unpublished first.
create function public.save_synced_lyrics(song_id uuid, synced_lyrics_path text)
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
  -- The file goes first, so the song never points to a missing file.
  if not exists (
    select 1 from storage.objects as o
    where o.bucket_id = 'songs'
      and o.name = save_synced_lyrics.synced_lyrics_path
      and (storage.foldername(o.name))[1] = save_synced_lyrics.song_id::text
  ) then
    raise exception 'Upload the synced lyrics file first' using errcode = 'PT422';
  end if;
  update public.songs as s
  set synced_lyrics_path = save_synced_lyrics.synced_lyrics_path
  where s.id = save_synced_lyrics.song_id;
end;
$$;

revoke execute on function public.save_synced_lyrics(uuid, text) from public, anon;
grant execute on function public.save_synced_lyrics(uuid, text) to authenticated;
