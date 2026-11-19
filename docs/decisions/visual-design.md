# Visual design

The Memphis look, the themes, the header and images. How to apply it in code: [`AGENTS.md`](../../AGENTS.md#ui) and
`brand-guide/`.

## D66 · The app looks Memphis; the logo is the chicken in any Memphis colour

- Code: `apps/web/src/index.css`, `apps/web/src/components/` (`controls.ts`, `logo-mark.tsx`, `section-heading.tsx`,
  `memphis-shapes.tsx`, `alert.tsx`, `google-button.tsx`), `apps/web/src/routes/__root.tsx`. Sam, 2026-11-18.
- **Memphis design** (1980s Memphis Group, `brand-guide/memphis-design.md`): bold geometric shapes, hard offset
  shadows, tilted cards, stripes, squiggles, confetti dots on a paper background. Every page, the player too (D70).
- **Colours:** the Memphis palette (pink, yellow, teal, periwinkle, coral, aqua) is the same in both themes, for
  fills, shapes and borders. Text on it is `on-pop` (dark ink, 4.5:1 or more). Text on the paper is `ink`,
  `ink-muted`, and the `accent` / `danger` / `success` text colours (4.5:1 in both themes).
- **Dark mode:** a "night paper" (deep navy) with the same bright shapes; shadows and borders use `ink`, so they turn
  light.
- **Logo:** the singing chicken shape only (`LogoMark`, from `brand-guide/logo/c-ra-icon-color.svg`), in any Memphis
  colour, next to the name "Cà Ra".
- **Font:** League Spartan (Fontsource, self-hosted): close to Futura, with Vietnamese letters.
- **Interaction:** buttons lift on hover (the shadow grows) and press in on click; focus is a dashed ink ring.
  Movement only without reduced motion. Decorative motion that starts by itself stops within 5 s, or has a pause
  control (WCAG 2.2.2).
- **Errors say what to do next:** `Alert` has a title, a hint and an optional action button.
- **Shared looks** live in `components/controls.ts` and `components/`: `field`, `segmentGroup` / `segment` (the current
  choice filled with ink), `iconButton` (square), `chip` (admin only), `SectionHeading` (a coloured diamond before an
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
- **Account menu** (a popover): the user's photo and name (D78), "Admin dashboard" (admins only), Sign out.
- **Tooltips** on icon controls: on hover after 300 ms and on keyboard focus; Escape hides them (WCAG 1.4.13). The
  accessible name says the same. None on touch screens.
- **One row on every phone:** below 360 px the logo shows only the chicken.
- **Tab titles:** "Cà Ra", "Cà Ra - Songs", "Cà Ra - Admin", "Cà Ra - [song]".
- **Rejected:** flags (a flag is a country); one language toggle (current or next?); a light ⇄ dark toggle (drops
  System); three theme icons (too wide); the native `title` tooltip (no keyboard focus).

## D50 · Song thumbnails from YouTube, as a responsive, lazy image

- Code: `packages/supabase-api/src/mappers.ts` (`toThumbnail`), `apps/web/src/songs/thumbnail.tsx`,
  `apps/web/public/_headers`, `apps/web/index.html`, `apps/web/e2e/thumbnails.spec.ts`.
- **Source:** `https://i.ytimg.com/vi/<id>/…`, built in the mapper; nothing stored. The app gets a `Thumbnail`
  (`src`, `srcSet`, `fallbackSrcSet`, `width`, `height`).
- **Files:** `mqdefault.jpg` (320×180), `hqdefault.jpg` (480×360) and `sddefault.jpg` (640×480) in `srcset`,
  `sizes` per place (the real drawn width). The player's cover on a Retina screen needs about 1000 px: `hqdefault`
  was blurry; `sddefault` is enough (about 31 KB). The 4:3 files' black bars are cropped by
  `object-fit: cover` in a 16:9 box.
- **Missing sizes:** `sddefault` doesn't exist for some low-resolution videos. YouTube answers a
  missing file with 404 and a 120×90 grey image, which the browser loads, so an image drawn at less than half its
  box's width (`naturalWidth` is in CSS pixels with `srcset`) counts as failed. A failed image tries again with only `mqdefault` and `hqdefault` in `srcset` (they exist for almost every
  video; when they don't either, the image ends as the empty box).
- **Loading:** `lazy` + `fetchpriority="auto"`, except the first images (first 3 rows, the player's cover): `eager` +
  `high`. `decoding="async"`. `preconnect` to `i.ytimg.com`.
- **No layout shift:** an `aspect-video` box with `width` / `height` (CLS < 0.1, tested in E2E).
- **Fade in** when loaded (not with reduced motion). A failed image leaves the tinted box.
- **Privacy and CSP:** `referrerpolicy="no-referrer"`; `img-src 'self' https://i.ytimg.com`; `alt=""` (the title is
  next to it).
- **Why:** YouTube's CDN serves every size, cached, free. Our private bucket would need a signed URL per image.
- **Rejected:** `maxresdefault` (1280×720: about 65 KB, slower to load, and missing for more videos); Storage
  (signed URLs, no cache); WebP (10–13% smaller, sometimes bigger); a blurred placeholder (one
  more request).
