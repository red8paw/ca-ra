# Visual design

The Memphis look, the themes, the header and images. How to apply it in code: [`AGENTS.md`](../../AGENTS.md#ui) and
[`docs/brand/`](../brand/memphis-design.md).

## D66 · The app looks Memphis; the logo is the chicken in any Memphis colour

- Code: `apps/web/src/index.css`, `apps/web/src/components/` (`controls.ts`, `logo-mark.tsx`, `section-heading.tsx`,
  `memphis-shapes.tsx`, `alert.tsx`, `google-button.tsx`), `apps/web/src/routes/__root.tsx`. Sam, 2026-11-18.
- **Memphis design** (1980s Memphis Group, [`docs/brand/memphis-design.md`](../brand/memphis-design.md)): bold geometric shapes, hard offset
  shadows, tilted cards, stripes, squiggles, confetti dots on a paper background. Every page, the player too (D70).
- **Colours:** the Memphis palette (pink, yellow, teal, periwinkle, coral, aqua) is the same in both themes, for
  fills, shapes and borders. Text on it is `on-pop` (dark ink, 4.5:1 or more). Text on the paper is `ink`,
  `ink-muted`, and the `accent` / `danger` / `success` text colours (4.5:1 in both themes).
- **Dark mode:** a "night paper" (deep navy) with the same bright shapes; shadows and borders use `ink`, so they turn
  light.
- **Logo:** the singing chicken shape only (`LogoMark`, from `docs/brand/logo/c-ra-icon-color.svg`), in any Memphis
  colour, next to the name "Cà Ra".
- **Font:** League Spartan (Fontsource, self-hosted): close to Futura, with Vietnamese letters.
- **Interaction:** buttons lift on hover (the shadow grows) and press in on click; focus is a dashed ink ring.
  Movement only without reduced motion. Decorative motion that starts by itself stops within 5 s, or has a pause
  control (WCAG 2.2.2).
- **Errors say what to do next:** `Alert` has a title, a hint and an optional action button.
- **Shared looks** live in `components/controls.ts` and `components/`: `field`, `segmentGroup` / `segment` (the current
  choice filled with ink), `iconButton` (square), `SectionHeading` (a coloured diamond before an
  uppercase title). Song cards: the picture in an ink frame that lifts and tilts on hover; search matches on a yellow
  marker.
- `index.html`'s `theme-color` follows the system theme only.
- **Rejected:** Memphis light only (drops D54); Lexend or Baloo 2 (less 80s); the AI logo's orange and navy (random);
  the bright palette as text colours (below 3:1 on the paper).

## D54 · Light, dark and system theme

- Code: `apps/web/src/index.css`, `apps/web/public/theme.js`, `apps/web/src/ui/theme.ts`, `theme-button.tsx`.
- **Three choices:** System (default), Light, Dark; one header button cycles them (D67). Saved on this device
  (`localStorage`, `ca-ra.theme`).
- **Tokens are `light-dark(light, dark)`** in `@theme`. They follow `color-scheme`: `<html>` gets `light dark`
  (system), or `light` / `dark` from `data-theme`.
- **No flash:** `public/theme.js`, a classic script in `<head>`, sets `data-theme` before the first paint.
- **Browser floor:** Chrome 123, Safari 17.5, Firefox 125 (`light-dark()` and the native popover). Older browsers get
  no colours; nothing checks.
- **Rejected:** a second token block under `[data-theme=light]` (values twice, and a `prefers-color-scheme` copy);
  the theme in the profile (Sam chose per device).

## D67 · Language and theme in the header; an Account menu holds the rest

- Code: `apps/web/src/routes/__root.tsx`, `apps/web/src/i18n/language-switch.tsx`, `apps/web/src/ui/theme-button.tsx`,
  `account-menu.tsx`, `apps/web/src/components/tooltip.tsx`.
- **Header, left to right:** logo, language switch, theme button, Account menu (signed in only).
- **Language:** `EN | VI`, the current one filled (a `fieldset` of two pressed buttons). Names: "VI Tiếng Việt".
- **Theme:** one button cycles System → Light → Dark; the icon shows the current one.
- **Account menu** (a popover): the user's photo and name (D78), Sign out.
- **Tooltips** on icon controls: on hover after 300 ms and on keyboard focus; Escape hides them (WCAG 1.4.13). The
  accessible name says the same. None on touch screens.
- **One row on every phone:** below 360 px the logo shows only the chicken.
- **Tab titles:** "Cà Ra", "Cà Ra - Songs", "Cà Ra - [song]".
- **Rejected:** flags (a flag is a country); one language toggle (current or next?); a light ⇄ dark toggle (drops
  System); three theme icons (too wide); the native `title` tooltip (no keyboard focus).

## D50 · Song covers: the album's, square, lazy

- Code: `apps/web/src/songs/cover.tsx`, `packages/backend-api/src/mappers.ts` (`toSong`), `supabase-api.ts`,
  `apps/web/public/_headers`, `apps/web/index.html`, `apps/web/e2e/covers.spec.ts`.
- **Source:** the album's `cover.jpg`, fit in 600 × 600 px by `song-library` (D83), on the NAS at `<ISRC>/cover.jpg`.
  The app gets `Song.coverUrl`, a signed link (D81) reused for 24 h (D65), so the list shows the same URLs each time
  and the browser keeps the images. The fake draws its covers (`data:` SVGs, D30).
- **One file, every place:** 600 px is enough for the player's 280 px cover on a Retina screen; the list's cards are
  smaller. One URL per song keeps the browser's cache simple.
- **Loading:** `lazy` + `fetchpriority="auto"`, except the first images (the first row, the player's cover): `eager` +
  `high`. `decoding="async"`. `preconnect` to the NAS.
- **No layout shift:** an `aspect-square` box with `width` / `height` (CLS < 0.1, tested in E2E).
- **Fade in** when loaded (not with reduced motion). A failed image leaves the tinted box.
- **CSP:** `img-src` lists the NAS and `data:` (the fake); `alt=""` (the title is next to it).
- **Why:** Sam's library has every album's cover; square is how covers are made, so nothing is cropped.
- **Rejected:** several sizes in `srcset` (a 600 px JPEG is ~60 KB; more files for little gain); YouTube thumbnails
  (no video any more); a public bucket for covers (the same rule as the audio: published songs only).
