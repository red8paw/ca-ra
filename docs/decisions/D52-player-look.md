# D52: The player looks like Apple Music's lyrics view

- **Status:** decided · Memphis controls in D69; background and dark page replaced by D70 (Sam: the reference video, Canvas 2D not PixiJS, full width with the header, a square
  cover; the details are Claude's) · 2026-11-14
- **Tags:** player, frontend, performance, lyrics
- **Code:** `apps/web/src/player/` (`cover-background.tsx`, `cover-sprites.ts`, `player-page.tsx`, `player.tsx`,
  `playback-controls.tsx`, `lyrics-canvas.tsx`, `song-actions.tsx`, `fullscreen-button.tsx`,
  `shortcuts-button.tsx`, `use-media-session.ts`, `switch-source.ts` `seek`), `apps/web/src/components/controls.ts`,
  `apps/web/src/index.css`, `apps/web/src/routes/__root.tsx`, `packages/lyrics-core/src/renderer.ts`,
  `packages/lyrics-core/src/layout.ts`, `packages/lyrics-core/src/timeline.ts` (`lyricItems`)
- **Related:** D14, D41, D42, D50, [`../player-style.md`](../player-style.md)

## Decision

1. **Target look:** the reference video and its effect names in [`player-style.md`](../player-style.md).
2. **Background:** Apple's recipe (4 rotating copies of the cover, blurred, more saturated), drawn with
   **Canvas 2D** on a 64 px wide canvas that CSS stretches to the window, at 15 fps. The filter values are
   tuned against the reference: Apple's contrast 1.9 and 50% black layer turn darker YouTube thumbnails black.
3. **Layout:** the player page uses the site's `max-w-6xl` width (every page has it since session 2); the site header stays. Two
   columns from 768 px (cover, title, artist, star, copy link | lyrics, controls); one column on phones.
4. **Cover:** the middle square of the 16:9 YouTube thumbnail (D50).
5. **Controls:** our own play / pause, time slider and times instead of the browser's `<audio controls>`.
   They read the audio's `timeupdate` (~4 per second), so React re-renders only the controls.
6. **Star and copy link:** next to the title. The star saves a favourite (D53).
7. **Lyrics:** by default left-aligned and white when sung (D55 makes both settings), translucent white before (`--color-ink-faint`, with
   `mix-blend-mode: plus-lighter`, so it takes the background's colour). A soft gradient edge wipes each word
   (still exactly on its timestamps, D41). A pause of 4 s or more (and an intro) shows 3 countdown dots. On a
   line change the list scrolls up in 0.5 s, starting 0.25 s early; lower lines follow 50 ms later each, and the
   finished line fades out. All of it is computed from the audio time, so seeking and pausing need no state.
8. **Keys and extras** (overnight UI loop, Claude's): Space plays / pauses, ← / → seek 5 s, ↑ / ↓ jump between
   lines, a click on a line sings from it; every seek goes through one guarded `seek` (D42). A shortcuts list, a
   full-screen button, and the song on the lock screen (Media Session). After a mouse click a player button gives
   up focus, so the next Space plays the song.

## Why

Sam picked the look. PixiJS (WebGL) would add a large library for one background; on a tiny canvas the big
blur costs almost nothing in Canvas 2D. If a browser can't animate it well, a simpler background replaces it.

## Rejected

- **PixiJS** (what Apple uses): too much for one background.
- **CSS blur on a full-size image:** the blur is computed at the full window size on every frame.
- **The twist filter:** not in Canvas 2D, and hardly visible after the blur.

## Consequences

- Unchecked: `ctx.filter` in Safari. Without it the copies are drawn sharp; then move the filter to CSS on the
  canvas.
- A song change doesn't cross-fade the background: the page fades it in once.
