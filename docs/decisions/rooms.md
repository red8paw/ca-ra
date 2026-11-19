# Karaoke rooms

## D62 · A room: one shared queue, Google sign-in, polling

- Code: `supabase/migrations/20261116120000_rooms.sql`, `Api` (`createRoom`, `joinRoom`, `listQueue`, `addToQueue`,
  `removeFromQueue`), `apps/web/src/rooms/`, `apps/web/src/routes/rooms/`. Sam: a room, Google sign-in, polling;
  Claude: the details.
- **At a party** one screen plays and everyone adds songs from their phone. The host starts a room and shares the
  link (`/rooms/<id>`). Guests sign in with Google and join. The id is a random uuid: the link is the invitation.
- **Tables:** `rooms` (id, host), `room_members` (room, user), `queue_items` (room, song, added by). The queue is the
  songs not sung yet, oldest first; the first one is singing now.
- **Rules:**
  - `create_room()` makes the room and the host's membership in one transaction.
  - `join_room(id)`: twice changes nothing; unknown id → `not_found`. `security definer`: a user can't see a room
    before joining.
  - Members read the queue and add published songs, as themselves, at the end: a column grant lets a client send
    only the room and the song, so nobody can jump the queue. A non-member reads an empty queue and can't add.
  - Only the host removes a song; a guest's remove deletes nothing.
  - A song unpublished while queued drops out.
- **The host's screen plays the queue** in the normal player. When the song ends, or the host taps Skip, it removes
  the song and the next one starts by itself (D58).
- **Polling:** every member's page reads the queue every 5 s while visible. The host reads it again right after a song
  ends, so the next song is always fresh.
- **Known limits:** "this screen plays" follows the signed-in user, not the device: the host on a second device plays
  there too (fix if needed: only the tab that started the room plays, via `sessionStorage`). Old rooms stay in the
  database.
- **Rejected:** Supabase Realtime (a socket, `wss:` in the CSP, missed events while reconnecting; if ever needed, an
  event only invalidates the query); a queue on one device; guests without an account; reordering, votes, limits, a
  QR code.

## D74 · The queue holds each song once

- Code: `supabase/migrations/20261119120000_queue_song_once.sql`, `fake-api.ts` (`addToQueue`), `room-page.tsx`.
- `unique (room_id, song_id)`: adding a song that is waiting or singing → `conflict`; the room says "“Title” is
  already in the queue." A sung or skipped song leaves the queue, so it can come back later.
- **Why:** the same song twice is a mistake, mostly two friends picking it at once. A constraint, so two phones at the
  same moment still get one row.
- **Rejected:** a check in the app only; hiding queued songs from the search.

## D68 · Start a room is a card on the home page

- Code: `apps/web/src/rooms/start-room-card.tsx`, `apps/web/src/routes/index.tsx`.
- A "Sing with friends" card: a title, one line, and Start a room (the page's one pink primary button). A tilted
  yellow Memphis card with the chicken in its corner.
- **Search stays first.** From 1024 px the card sits beside the title and search; smaller screens, under the search,
  compact. Rooms start only from the home page.
- **Rejected:** a header button (hid the feature); a big hero card above the search; a card under the search on every
  screen.

## D73 · The room page: the lyrics and a room panel side by side

- Code: `apps/web/src/rooms/room-page.tsx`, `player-page.tsx` (`withHeader`), `apps/web/src/ui/copy-link-button.tsx`,
  `apps/web/src/search/search-box.tsx`. Sam, from screenshots.
- **The host's laptop (1024 px and up):** lyrics and controls on the left, a 360 px room panel on the right, in the
  player's vertical middle; a long queue scrolls inside it, with no scrollbar.
- **No song header in a room** (cover, title, star, link): "Singing now" shows the song once. Full screen shows it
  (D75).
- **The panel:** the room title with **Share** (copies the link; a tick, "Copied", green for 2 s), one friendly line,
  **Singing now**, then **Up next** with the search above it. Both lists use the same row; the host's ✕ is Skip on the
  current song, Remove on the others.
- **A guest, an empty room, under 1024 px:** the same panel in one column (the host's player above it).
- The search in a room hides "Can't find your song?": there it fills the queue.
- **Rejected:** an "Up next" bar under the player (search must be on screen); a queue drawer; a framed "Singing now"
  card with a star.
