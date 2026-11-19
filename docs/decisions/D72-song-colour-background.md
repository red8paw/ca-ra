# D72: The player's background: Memphis shapes in the cover's colours, drifting

- **Status:** decided (Sam, 2026-11-18: option B of three; each shape a colour of the cover, made bright; lyrics unchanged)
- **Tags:** player, frontend, styling, performance
- **Code:** `apps/web/src/player/song-colors.ts`, `apps/web/src/player/song-background.tsx`,
  `apps/web/src/player/confetti.ts`, `apps/web/src/components/confetti-shapes.ts`,
  `apps/web/src/player/player-page.tsx`, `apps/web/src/player/karaoke-settings.ts`, `apps/web/src/index.css`
- **Related:** D52, D55, D66, D70

## Decision

1. **The shapes take the cover's hues**, so every song looks different. The browser draws the YouTube thumbnail
   at 32 × 18 px; pixels fall into coarse colour bins (4 steps per channel), colourful pixels count more. The
   circle, triangle, zigzag and stripes take the four biggest bins; grey bins and hues within 30° of one already
   picked are skipped (they would look the same). Many covers have one or two hues (skin, warm light): the missing
   shapes take the main hue turned 90°, 180° and 270° round the colour wheel, so no colour repeats. `i.ytimg.com`
   sends CORS headers, so the image loads with `crossOrigin="anonymous"` and the canvas can read it. No library.
2. **Made bright like the Memphis palette:** each shape keeps its bin's hue with the palette's lightness and
   colourfulness, in CSS: `oklch(from rgb(…) 0.78 max(c, 0.14) h)`. A cover's real colours average out to
   browns and greys, and a near-black shape disappears on the dark paper.
3. **Defaults** (the sign-in page's yellow circle, aqua triangle, coral zigzag) only when the thumbnail can't be
   loaded or read, or is black and white; the stripes are ink then.
4. **Big flat shapes** behind the page: a circle, a triangle, stripes and a zigzag, at the edges and never
   behind text (the lyrics canvas, the artist, the times). On a phone the page is taller than the screen, so the
   shapes scroll with it and only the circle shows, behind the header's buttons.
5. **They drift for the whole song**: CSS animations of `translate` and `rotate` (6–9 s, back and forth), no frame
   loop next to the lyrics canvas. D66's "stops within 5 s" doesn't hold, so the **Background setting is the pause
   control** (WCAG 2.2.2): **Moving** or **Still**. Nothing moves with the system's reduced motion.
6. **4–7 small shapes ("confetti")**, 30–50 px, from 8 flat shapes (diamond, star, moon, sun, plus, ring,
   lightning, pencil; one SVG path each, no icon library), each a different shape, in one of the cover's colours,
   turned at random. They sit in 10 fixed free spots (the middle of the header, above the cover, under the
   controls, the side margins from 1280 px), never on the text or the big shapes; a throwaway script checked the
   spots at 1024–1920 px wide. The random numbers are seeded by the song's ID, so a song looks the same every
   time (and on a room's screen). They drift a little, with the same pause control. None on a phone: no free
   space there.
7. **The lyrics keep their colours (D70).** The shapes show once the thumbnail has loaded or failed, so they
   don't change colour on the way in.

## Why

Sam picked option B from screenshots of three: still shapes, drifting shapes, colour only. Still is B paused.
Sam's aim: the cover's colours make the background different on every song, so it isn't boring.

## Rejected

- **Still shapes only (A):** Sam wanted an animation.
- **Colour only (C):** too quiet for a karaoke screen.
- **Snap to the nearest Memphis colour:** few choices, so many songs look alike.
- **Defaults to fill in for a cover with few colours:** the same colours come back on many songs.
- **Repeat the hues of a cover with few colours:** many covers came out orange × 3.
- **The cover's colours as they are:** muddy browns and greys; Sam picked the bright version from screenshots.
- **Unsung lyrics in the song colour:** Sam didn't ask for it; the lyrics stay as D70 set them.
- **Confetti at truly random positions:** would land behind the lyrics. Fixed free spots, picked at random.
- **A new random scene on every visit:** the same song would change on each reload; harder to test.
- **Calm** (a slower speed, D55): with CSS speeds per shape it is one more setting for little; a saved Calm moves.

## Consequences

- The old cover background (`cover-background.tsx`, `cover-sprites.ts`, D52 item 2) is deleted.
- On a phone only the circle shows, so only the main colour.
- CSS relative colour needs Chrome 119, Safari 18 or Firefox 128; an older browser shows no shape colour.
- `Circle`, `Triangle`, `Stripes` and `Squiggle` take an optional CSS `color` besides their class; `Stripes`
  stays ink without one (the sign-in page).
