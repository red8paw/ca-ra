# D75: Full screen shows the song only

- **Status:** decided (Sam, 2026-11-19)
- **Tags:** player, frontend, rooms, styling
- **Code:** `apps/web/src/player/fullscreen-button.tsx`, `player-page.tsx`, `player.tsx`, `lyrics-canvas.tsx`,
  `apps/web/src/index.css` (`fullscreen` and `wide` variants), `apps/web/src/rooms/room-page.tsx`
- **Related:** D52, D62, D70, D72, D73

## Decision

1. **Full screen is the song's `<article>`, not the page.** It shows only the cover row (thumbnail, title, favourite,
   link), the lyrics and the time with play / pause. No app header, sound, Key or settings; no room panel, so no
   "Up next": full screen is for singing.
2. **The cover sits on top,** in the phone's row, on the song page and in a room (a room shows it only in full
   screen). The lyrics take the height that is left. The width stays the app's (`max-w-6xl`).
3. **Escape leaves full screen.** No exit button.
4. **A room stays in full screen from song to song:** the article stays, only the player inside it starts again.
5. **No landscape lock on phones** (Claude's recommendation; Sam was unsure). iPhone Safari has no full screen for a page anyway; in landscape a phone shows
   about one lyric line, in portrait about eight.

## Rejected

- **The whole page in full screen** (before): the app header and the room panel take the singers' space.
- **An exit button:** Escape is enough; the button row would take space from the lyrics.
- **`screen.orientation.lock("landscape")`:** Android only, and it leaves less room for the lyrics.
