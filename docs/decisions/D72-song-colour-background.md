# D72: The player's background: Memphis shapes in the cover's colours, drifting

- **Status:** decided (Sam, 2026-11-18/19, from screenshots) · the one place for the player's background
- **Tags:** player, frontend, styling, performance
- **Code:** `apps/web/src/player/` (`song-background.tsx`, `song-colors.ts`, `confetti.ts`),
  `apps/web/src/components/` (`memphis-shapes.tsx`, `confetti-shapes.ts`), `apps/web/src/index.css` (`drift`)
- **Replaces:** the blurred cover background (D52 item 2), its Calm speed (D55), the hidden setting (D70 items 2–3)

## Decision

1. **Shapes:** a big circle, triangle, stripes and zigzag at the edges, and 4–7 small shapes (diamond, star,
   moon, sun, plus, ring, lightning, pencil; 30–50 px) in 10 fixed free spots. None is ever behind text or
   controls. On a phone only the circle shows (behind the header's buttons): there is no other free space.
2. **Colours from the cover**, so every song looks different: the 32 × 18 px thumbnail's pixels go into coarse
   colour bins; the four biggest give the big shapes (greys skipped, hues under 30° apart count once). Each keeps
   its hue with Memphis brightness: `oklch(from rgb(…) 0.78 max(c, 0.14) h)`. A cover with fewer hues turns its
   main one by 90°, 180°, 270°. The small shapes take one of those four colours.
3. **Defaults** (yellow, aqua, coral, ink stripes) only when the thumbnail can't load or has no colour.
4. **Random but stable:** the small shapes' picks are seeded by the song ID, so a song always looks the same.
5. **They drift all song long** (CSS `translate` and `rotate`, no frame loop). The **Background setting**
   (Moving / Still) is the pause control (WCAG 2.2.2); nothing moves with reduced motion.
6. **The lyrics keep their D70 colours.**

## Rejected

- **Still shapes, or colour only:** Sam wanted an animation.
- **Unsung lyrics in the cover colour:** not asked for.
- **Snapped to the Memphis palette, or the cover's real colours:** too alike, or muddy and dark.
- **Defaults or repeats to fill a cover with few colours:** the same colours on many songs.
- **Small shapes anywhere, or new ones on each visit:** they'd cover lyrics; a song would change on reload.
- **Calm:** one more setting for little.

## Consequences

- CSS relative colour needs Chrome 119, Safari 18 or Firefox 128; older browsers show the shapes without colour.
- Below 1280 px the side-margin spots hide, so a song may show fewer than 4 small shapes.
