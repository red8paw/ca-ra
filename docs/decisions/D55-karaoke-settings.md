# D55: Karaoke settings on this device; fonts self-hosted with Fontsource

- **Status:** decided (Sam, 2026-11-15) · Background setting: Moving / Still in D72
- **Tags:** player, lyrics, frontend, performance
- **Code:** `apps/web/src/player/karaoke-settings.ts`, `apps/web/src/player/karaoke-settings-button.tsx`,
  `apps/web/src/player/lyrics-fonts.ts`, `apps/web/src/components/popover-button.tsx`,
  `apps/web/src/player/lyrics-canvas.tsx`, `apps/web/src/player/song-background.tsx`,
  `packages/lyrics-core/src/layout.ts`, `packages/lyrics-core/src/renderer.ts`
- **Related:** D21, D52, D54

## Decision

1. **Settings:** lyrics font, text size (S / M / L / XL: ×0.8, ×1, ×1.25, ×1.5 of the size the width gives),
   alignment (left like Apple Music, or centred like classic karaoke), sung-word colour (white, the reference
   video's cream `#fff6d5`, or the accent), and background motion (moving, calm, still; now Moving / Still, D72).
2. **Saved on this device** (`localStorage`, key `ca-ra.karaoke`), parsed with zod (D21): each bad or missing
   value falls back to its default on its own. The right text size depends on the screen (phone or TV).
3. **One store for the page** (`useSyncExternalStore`), so the lyrics canvas and the background change together.
4. **Live:** a "Lyrics settings" popover at the bottom corner, without a backdrop, so the lyrics change next to it.
5. **Fonts:** a short list of Google Fonts that have Vietnamese letters, self-hosted with Fontsource packages:
   Vite bundles the files, so they load from our own origin (CSP `font-src 'self'`) and the browser never calls
   Google. A font loads only when it is picked. The list: Default (the page's font), Be Vietnam Pro, Nunito,
   Montserrat, Lexend, Playfair Display, Dancing Script. The canvas waits for the font's files
   (`document.fonts.load` with the lyrics' text, so only the Latin and Vietnamese subsets download); while a new
   font loads, the old one stays.
6. _(Replaced by D72.)_ **Calm** uses the reduced-motion speeds; the system's reduced-motion setting still makes "moving" calm.
   **Still** draws one frame and only redraws after a resize.

## Why

Sam asked for font and size settings and picked alignment, sung colour and background motion from Claude's list.
A per-device setting needs no migration.

## Rejected

- **Google Fonts CDN, any font:** opens the CSP, sends each visitor's IP to Google, and many fonts have no
  Vietnamese letters.
- **Font files copied into the repo:** updated by hand, licences kept by hand.
- **Settings in the profile (Supabase):** a migration, and a TV and a phone want different sizes.
- **Countdown dots on / off:** not picked.

## Consequences

- A settings change builds a new lyrics renderer (it re-measures every line); it is rare.
- The cream is a theme token (`--color-cream`), so the canvas and the swatch share it.
