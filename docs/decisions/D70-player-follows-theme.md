# D70: The player follows the theme, on the Memphis paper; a Memphis background comes later

- **Status:** decided (Sam, 2026-11-18) · background in D72
- **Tags:** player, frontend, styling, lyrics
- **Code:** `apps/web/src/player/` (`player-page.tsx`, `lyrics-canvas.tsx`, `karaoke-settings-button.tsx`),
  `apps/web/src/index.css`, `apps/web/public/theme.js`, `apps/web/src/ui/theme.ts`, `apps/web/src/auth/sign-in.tsx`,
  `apps/web/src/player/lyrics-fonts.ts`
- **Related:** D52, D54, D55, D66, D69

## Decision

1. **The player follows the theme** (light, dark or system), like every other page. It sits on the Memphis paper,
   with its dots. This replaces D54 item 5 (the player is dark in every theme) and D52's background.
2. _(Done in D72.)_ **The cover background is off** for now: first the lyrics colours must work on the paper in both themes. A new
   background in the Memphis style replaces it later (Sam picks from options).
3. _(Done in D72.)_ **The Background setting (D55 `motion`) is hidden** while there is no background. Its code stays, with a
   `shortcut:` comment, until the new background is in.
4. **No `plus-lighter` blend on the lyrics:** on light paper it turns every colour white.
5. **The lyrics redraw on a theme change** (a picked theme or the system's): the canvas reads the colour tokens when
   it builds its renderer, so a theme change builds a new one.
6. **The lyrics' Default font is League Spartan,** the app's font (D66): the page loads it already. The canvas waits
   for its files before it draws with it, like the other lyrics fonts (D55). The stored value stays `system`, so
   saved settings keep working. This replaces D69 item 3.
7. **Teal replaces Cream** as a sung colour: `--color-lyrics-teal`, the Memphis teal, darker on light paper (5.1:1
   on light, 9.1:1 on dark). Cream was invisible on light paper. A saved Cream becomes White.
8. **Unsung lines keep 4.5:1 on the paper:** `--color-ink-faint` is 60% ink in light (4.7:1, was 2.5:1) and 50% in
   dark (5.2:1).
9. **The cover is 280 px and starts at the header logo** (was 320 px, centred in a 1/3 column): a fixed first
   column, and the lyrics take the rest. This replaces D69 item 2's column split.

## Why

Sam wants one look across the app (D66). The glow of D52 needed a dark cover background, which doesn't fit Memphis
paper.

## Rejected

- **Keep the player dark in every theme** (D54 item 5): it looks like a different app.
- **The system font for the lyrics** (D69 item 3): reads a little better at a distance, but the player is the
  only place that doesn't look like the app.
- **Design the new background first:** the lyrics colours must work on plain paper before anything moves behind
  them.

## Consequences

- `theme.js` no longer marks song links dark; `clearBootDarkMark` is gone.
- D72 brings the background and the Background setting back; the old cover code is deleted.
- E2E: `theme.spec.ts` checks the player's body and lyrics colours follow the theme, also while a song is open.
