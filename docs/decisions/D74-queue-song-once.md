# D74: A room's queue holds each song once

- **Status:** decided (Sam, 2026-11-19)
- **Tags:** data, supabase, rooms
- **Code:** `supabase/migrations/20261119120000_queue_song_once.sql`, `packages/supabase-api/src/fake/fake-api.ts`
  (`addToQueue`), `apps/web/src/rooms/room-page.tsx`
- **Related:** D62 (adds a rule to it), D36, D46 (rule 21)

## Decision

1. **`unique (room_id, song_id)` on `queue_items`.** Adding a song that is already waiting or singing → `conflict`.
   The room says "“Title” is already in the queue."
2. **A sung or skipped song leaves the queue,** so it can be queued again later.
3. The migration keeps the oldest of any duplicates already queued.

## Why

The same song twice in one evening's queue is a mistake, mostly two friends picking it at once. A constraint, not
an app check, so two phones adding it at the same moment still get one row.

## Rejected

- **A check in the app only:** two adds at once both pass it.
- **Hiding queued songs from the search:** more code; the message is enough.
