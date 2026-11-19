-- D74: a room's queue holds each song once. A sung or skipped song leaves the queue, so it can come back later.
-- Keep the oldest of any duplicates already queued, so the rule can be added.
delete from public.queue_items as item
using public.queue_items as older
where older.room_id = item.room_id
  and older.song_id = item.song_id
  and (older.created_at, older.id) < (item.created_at, item.id);

-- In the database, not only in the app: two phones adding the same song at once get one row (23505 → conflict).
alter table public.queue_items
  add constraint queue_items_room_id_song_id_key unique (room_id, song_id);
