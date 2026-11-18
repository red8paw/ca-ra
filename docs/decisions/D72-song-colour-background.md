# D72: The player's background: Memphis shapes in the song's colour, drifting

- **Status:** decided (Sam picked option B of three, 2026-11-18)
- **Tags:** player, frontend, styling, lyrics, performance
- **Code:** `apps/web/src/player/song-color.ts`, `apps/web/src/player/song-background.tsx`,
  `apps/web/src/player/player-page.tsx`, `apps/web/src/player/lyrics-canvas.tsx`,
  `apps/web/src/player/karaoke-settings.ts`, `apps/web/src/index.css`
- **Related:** D52, D55, D66, D70

## Decision

1. **A song colour from the thumbnail.** The browser draws the YouTube thumbnail at 32 × 18 px and each pixel
   votes for the Memphis colour with the nearest hue, weighted by how colourful it is. The choices: pink, coral,
   yellow, aqua, periwinkle (teal is left out: its hue is aqua's). A grey cover is pink. `i.ytimg.com` sends
   CORS headers, so the image loads with `crossOrigin="anonymous"` and the canvas can read it. No library.
2. **Unsung lyrics take the song colour** (Sam liked this in Apple's look): a token per colour,
   `--color-unsung-*`, made darker on the light paper (4.6:1) and lighter on the dark (7:1; less looks muddy).
   If the song colour is the sung colour's family (Pink with pink, Teal with aqua), the unsung lines stay
   `--color-ink-faint`, so the highlight still shows.
3. **Big flat shapes in the song colour** behind the page: a circle, a triangle, ink stripes and a zigzag, at the
   edges and never behind text (the lyrics canvas, the artist, the times). On a phone the page is taller than the
   screen, so the shapes scroll with it and only the circle shows, behind the header's buttons.
4. **They drift for the whole song**: CSS animations of `translate` and `rotate` (6–9 s, back and forth), no frame
   loop next to the lyrics canvas. D66's "stops within 5 s" doesn't hold, so the **Background setting is the pause
   control** (WCAG 2.2.2): **Moving** or **Still**. Nothing moves with the system's reduced motion.
5. **No colour, no shapes:** until the thumbnail loads, or if it fails, the page is the plain paper (D70).

## Why

Sam picked option B from screenshots of three: still shapes, drifting shapes, colour only. Still is B paused.

## Rejected

- **Still shapes only (A):** Sam wanted an animation.
- **Colour only (C):** too quiet for a karaoke screen.
- **The song colour mixed with ink, computed per song:** yellow turned a dusty rose. Fixed tokens per colour are
  checked once and look like the colour.
- **Calm** (a slower speed, D55): with CSS speeds per shape it is one more setting for little; a saved Calm moves.

## Consequences

- The old cover background (`cover-background.tsx`, `cover-sprites.ts`, D52 item 2) is deleted.
- The lyrics canvas builds a new renderer when the colour arrives (a moment after the page opens).
- E2E: `theme.spec.ts` compares the lyrics' ink to the paper, not to mid-grey: a song colour on the dark paper is
  lighter than the paper but darker than grey.
