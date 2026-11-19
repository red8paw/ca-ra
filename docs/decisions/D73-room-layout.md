# D73: The room page: the lyrics and a room panel side by side

- **Status:** decided (Sam, 2026-11-19, from screenshots)
- **Tags:** frontend, rooms, player, styling
- **Code:** `apps/web/src/rooms/room-page.tsx`, `apps/web/src/player/player-page.tsx` (`withHeader`),
  `apps/web/src/ui/copy-link-button.tsx`, `apps/web/src/search/search-box.tsx`
- **Related:** D62, D66, D72

## Decision

1. **The host's laptop (1024 px and up):** the lyrics and controls on the left, a 360 px room panel on the right.
   The host sees the lyrics, adds songs and runs the queue without scrolling. The panel sits in the player's
   vertical middle, like the song page's cover; a long queue scrolls inside it, with no scrollbar.
2. **The player has no song header in a room** (cover, title, star, link): "Singing now" shows the song once.
3. **The panel:** the room title with **Share** (copies the link; a tick, "Copied" and green for 2 s, like the
   song page's link button), one friendly line, **Singing now**, then **Up next** with the search above its list.
   Both lists use the same row; the host's ✕ is Skip on the song singing now, Remove on the others.
4. **A guest, an empty room, and screens under 1024 px:** the same panel in one column (the host's player above it).
5. **The search in a room hides the "Can't find your song?" form:** there it fills the queue.

## Why

The host plays and adds songs on one laptop (the demo), and the old page put the queue under a full-screen player.

## Rejected

- **An "Up next" bar under the player, the queue below:** the host adds songs, so search must be on screen.
- **A queue drawer:** hidden by default, and a new pattern.
- **A "Singing now" card with a frame, and a star on it:** Sam: the section heading already separates it.
