# D62: Karaoke rooms: one shared queue, Google sign-in, polling

- **Status:** accepted (Sam: a room, Google sign-in, polling · Claude's recommendation: the details) · 2026-11-16
- **Tags:** data, supabase, security, frontend, player
- **Code:** `supabase/migrations/20261116120000_rooms.sql`, `packages/supabase-api/src/api.ts` (`createRoom`,
  `joinRoom`, `listQueue`, `addToQueue`, `removeFromQueue`), `packages/supabase-api/src/fake/fake-api.ts`,
  `packages/supabase-api/src/supabase/supabase-api.ts`, `apps/web/src/rooms/`, `apps/web/src/routes/rooms/`
- **Related:** D06b, D16, D36, D46 (rule 21), D53, D58

## Decision

1. **A room.** At a party one screen plays the songs, and everyone adds songs from their phone. The host
   taps "Start a room" and shares the link (`/rooms/<id>`). Guests open it, sign in with Google (D16) and
   join. The id is a random uuid, so the link is the invitation: it can't be guessed.
2. **Tables:** `rooms` (id, host), `room_members` (room, user) and `queue_items` (room, song, added by). The
   queue is the songs not sung yet, oldest first; the first one is the one singing now.
3. **Rules (RLS and SQL functions):**
   - `create_room()` makes the room and its host's membership in one transaction (D36).
   - `join_room(id)` adds the user as a member; twice changes nothing; an unknown id → `not_found`. It is
     `security definer` because a user can't see a room before they join it.
   - Members read the queue and add published songs, as themselves, at the end: a client may send only the
     room and the song (a column grant), so it can't set `created_at` and jump the queue. A non-member reads
     an empty queue and can't add (`forbidden`).
   - Only the host removes a song. A guest's remove deletes nothing, like another user's unstar (D53).
4. **The host's screen plays the queue.** It shows the first song in the normal player (D52). When the song
   ends, or the host taps Skip, it removes that song and the next one starts by itself (D58).
5. **Polling, not Realtime.** Every member's page reads the queue every 5 s while the page is visible. The host
   reads it again right after a song ends, so the next song is always the latest one.

## Why

A queue that everyone adds to is how karaoke works at a party, and it shows RLS with more than one user. The
queue changes a few times per song (about 4 minutes), so 5 s late is fine, and the moment that must be right
(which song plays next) reads fresh data. 10 people polling every 5 s is 2 requests a second, only while
the page is visible.

## Rejected

- **Supabase Realtime.** Faster updates, but a socket, `wss://` in the CSP, missed events while it reconnects,
  and delete events that can't be filtered by room. It solves a speed problem the queue doesn't have. If
  instant updates are ever needed: a Realtime event only invalidates the query; the data still comes from
  `listQueue`.
- **A queue on one device only** (no backend): only the host could add songs.
- **Guests without an account** (anonymous sign-in): against D16, and RLS needs a user.
- **Reordering, votes, a limit per guest, a QR code:** nobody asked; the link is enough.

## Consequences

- **The migration must be applied before a push:** `supabase db push`. Until then CI's contract tests on the
  hosted project fail on rule 21, and the deployed rooms would fail.
- **The host uses one screen (known limit, Sam 2026-11-17).** "This screen plays" follows the signed-in user, not
  the device. If the host also opens the room on a phone, the phone plays too, and its next poll cuts its own
  song. If that matters: only the tab that started the room plays (remember the room id in `sessionStorage`);
  the host's other devices show the queue with Skip and Remove.
- Old rooms stay in the database. They are a few rows each. Delete them if that ever matters.
- A song unpublished while it is queued drops out of the queue (the query reads published songs only).
