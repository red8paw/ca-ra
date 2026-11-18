# D54: Light, dark and system theme; the player stays dark

- **Status:** decided (Sam, 2026-11-15) · supersedes D14 · item 5 superseded by D70
- **Tags:** styling, frontend
- **Code:** `apps/web/src/index.css`, `apps/web/public/theme.js`, `apps/web/src/ui/theme.ts`,
  `apps/web/src/ui/theme-button.tsx`, `apps/web/src/player/player-page.tsx`, `apps/web/src/admin/review-player.tsx`
- **Related:** D14, D20, D52, D55

## Decision

1. **Three choices:** System (the default), Light, Dark. One header button cycles through them (D67).
2. **Saved on this device** (`localStorage`, key `ca-ra.theme`). A theme suits the device, not the account.
3. **Tokens are `light-dark(light, dark)`** values in `@theme`. They follow the CSS `color-scheme` of the element
   that uses them: `<html>` gets `light dark` (system), or `light` / `dark` from `data-theme`.
4. **No flash:** `public/theme.js` is a classic script in `<head>` that sets `data-theme` before the first paint
   (CSP allows it: same origin).
5. **The player is dark in every theme** (like Apple Music and Spotify): the lyrics glow with `plus-lighter` on
   the cover background. The player page marks itself `data-always-dark` and `html:has([data-always-dark])` turns
   the whole page dark; the admin review player is a dark card (`scheme-dark`). A song link opened directly is
   dark from the first paint: `theme.js` marks `<html data-always-dark>` for `/songs/…`, and the page React shows
   clears that mark on mount (`clearBootDarkMark`): the player's own mark takes over, and a "not found" or sign-in
   page follows the theme.
6. **Light colours keep WCAG AA:** the accent, danger and success text colours are darker in light (4.5:1 or more on
   the background).

## Why

Sam asked for light, dark and system. `light-dark()` keeps one line per token and needs no script for the system
theme. A dark island is one `color-scheme: dark`.

## Rejected

- **A second token block under `[data-theme=light]`:** the dark values would be needed twice (root and the
  player), and the system theme would need a `prefers-color-scheme` copy of the light block.
- **A light player:** the lyrics blend and the cover background are built for dark (D52).
- **Saving the theme in the profile:** see item 2 (Sam chose this device).

## Consequences

- The lyrics canvas reads tokens through `color` (only a colour property resolves `light-dark()`). It is
  `forced-color-adjust: none`, or Windows high contrast would replace that colour and the lyrics would vanish.
- **Browser floor:** Chrome 123, Safari 17.5, Firefox 125 (2024): `light-dark()`, and the native popover the
  Account menu and the player's popovers use. Older browsers get no colours; nothing checks for them.
