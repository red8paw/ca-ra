# D72: The player's background: Memphis shapes in the thumbnail's colours, drifting

- **Status:** decided (Sam picked option B of three, 2026-11-18; then: each shape its own colour, lyrics unchanged)
- **Tags:** player, frontend, styling, performance
- **Code:** `apps/web/src/player/song-colors.ts`, `apps/web/src/player/song-background.tsx`,
  `apps/web/src/player/player-page.tsx`, `apps/web/src/player/karaoke-settings.ts`, `apps/web/src/index.css`
- **Related:** D52, D55, D66, D70

## Decision

1. **The shapes' colours come from the thumbnail.** The browser draws the YouTube thumbnail at 32 × 18 px and
   each pixel votes for the Memphis colour with the nearest hue, weighted by how colourful it is. The choices:
   pink, coral, yellow, aqua, periwinkle (teal is left out: its hue is aqua's). The circle takes the winner, the
   triangle the second, the zigzag the third; a colour with under 5% of the votes doesn't count. `i.ytimg.com`
   sends CORS headers, so the image loads with `crossOrigin="anonymous"` and the canvas can read it. No library.
2. **Defaults:** the sign-in page's colours (yellow circle, aqua triangle, coral zigzag) when the thumbnail
   can't be loaded or read, and to fill in when it has fewer than three colours. The stripes stay ink.
3. **Big flat shapes** behind the page: a circle, a triangle, ink stripes and a zigzag, at the
   edges and never behind text (the lyrics canvas, the artist, the times). On a phone the page is taller than the
   screen, so the shapes scroll with it and only the circle shows, behind the header's buttons.
4. **They drift for the whole song**: CSS animations of `translate` and `rotate` (6–9 s, back and forth), no frame
   loop next to the lyrics canvas. D66's "stops within 5 s" doesn't hold, so the **Background setting is the pause
   control** (WCAG 2.2.2): **Moving** or **Still**. Nothing moves with the system's reduced motion.
5. **The lyrics keep their colours (D70).** The shapes show once the thumbnail has loaded or failed, so they
   don't change colour on the way in.

## Why

Sam picked option B from screenshots of three: still shapes, drifting shapes, colour only. Still is B paused.
Every shape in its own colour from the cover ties the page to the song and keeps the Memphis mix of colours.

## Rejected

- **Still shapes only (A):** Sam wanted an animation.
- **Colour only (C):** too quiet for a karaoke screen.
- **One song colour for every shape:** flat; Sam wanted each shape in its own colour.
- **Unsung lyrics in the song colour:** Sam didn't ask for it; the lyrics stay as D70 set them.
- **Calm** (a slower speed, D55): with CSS speeds per shape it is one more setting for little; a saved Calm moves.

## Consequences

- The old cover background (`cover-background.tsx`, `cover-sprites.ts`, D52 item 2) is deleted.
- On a phone only the circle shows, so only the main colour.
