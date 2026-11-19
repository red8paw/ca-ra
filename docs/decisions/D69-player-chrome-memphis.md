# D69: The player's controls are Memphis; the lyrics and background stay Apple Music

- **Status:** decided (Sam, 2026-11-18) · item 3 (font) superseded by D70
- **Tags:** player, frontend, styling, lyrics
- **Code:** `apps/web/src/player/` (`player-page.tsx`, `player.tsx`, `playback-controls.tsx`, `key-controls.tsx`,
  `karaoke-settings-button.tsx`, `shortcuts-button.tsx`, `song-actions.tsx`, `lyrics-canvas.tsx`),
  `apps/web/src/components/` (`controls.ts`, `popover-button.tsx`, `not-found.tsx`), `apps/web/src/index.css`
- **Related:** D52, D54, D55, D66

## Decision

1. **Memphis controls, D52 core** _(dark page and background replaced by D70, D72)_: the page stays dark, with the cover-colour background and the glowing lyrics
   (D52). Everything around them is Memphis (D66): the cover in an ink frame with a hard shadow, the title in League
   Spartan, a round pink Play button that presses like the other buttons, a pink time slider, the sound switch and
   Key as segment groups, square icon buttons, popovers with an ink frame and a hard shadow, and the errors as
   `Alert`s with a next step.
2. **Width stays** `max-w-6xl` (1152 px), like every page. The lyrics column is now 2/3 of it (was 3/5), so the
   sound switch, Key and the icon buttons fit on one line at 1280 px. The cover stays 320 px.
3. **The lyrics' Default font stays the system font.** It is set on the lyrics canvas only (also in the admin review
   player, which used League Spartan by inheritance before); the rest of the page uses League Spartan.
4. **One icon button:** `iconButton` in `controls.ts` is the square Memphis one (header, favourites row, player). The
   old round one is gone.

## Why

The glow is the feature: Memphis paper would break `mix-blend-mode: plus-lighter` on the lyrics. The controls were
the last place with the old rounded look. A wider page would need the header to widen too, for little gain. The
system font reads best at karaoke distance, and the canvas doesn't wait for a font to load.

## Rejected

- **Full Memphis** (paper, bright shapes, new lyrics colours): replaces D52, too big two days before the demo.
- **A wider player page** (1536 px): Sam keeps one width for all pages.
- **League Spartan as the lyrics' Default font:** less readable for Vietnamese at a distance; the canvas would wait
  for it.

## Consequences

- `chip` is now used by the admin pages only.
- The room page (host's screen) shows the same player.
