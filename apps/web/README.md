# apps/web

The ca-ra frontend: a React + Vite single-page app. This page is a map; each rule lives in its decision
([`docs/decisions/`](../../docs/decisions/README.md)), linked by ID.

```sh
pnpm dev           # http://localhost:5173, on the fake Api (signed in as admin, sample songs)
pnpm screenshot /  # light + dark, desktop + phone, in test-results/screenshots/ (needs pnpm dev)
```

## Folders (`src/`)

| Folder        | What                                                                                  |
| ------------- | ------------------------------------------------------------------------------------- |
| `routes/`     | one file per URL (TanStack Router, file-based, each route its own chunk, D38)         |
| `player/`     | the song page: audio, key change, lyrics canvas, settings, background                 |
| `search/`     | search box, Vietnamese normalisation, match highlight, "request this song"            |
| `songs/`      | home page: song list (virtualized), favourites, thumbnails                            |
| `rooms/`      | the shared queue (D62, D73)                                                           |
| `admin/`      | requests, song list, song page, add a song, re-tap timings                            |
| `auth/`       | Google sign-in, the profile                                                           |
| `i18n/`       | English and Vietnamese catalogs                                                       |
| `ui/`         | app-wide pieces that use the api or state: account menu, theme button                 |
| `components/` | visual-only pieces (logo, shapes, `Alert`, `controls.ts`); can't import the api (D79) |
| `api/`        | `api.ts`: the one `api` the app imports, fake or Supabase (D39)                       |

`functions/` (next to `src/`) holds the two Cloudflare Pages Functions that sign song file links (D81).

## Libraries

| Library                 | Job                                                                           | Why                    |
| ----------------------- | ----------------------------------------------------------------------------- | ---------------------- |
| React 19 + Vite         | SPA; the heavy work runs in the browser                                       | D04                    |
| TanStack Router         | type-safe routes; the search query in the URL                                 | D18, D38               |
| TanStack Query          | server data: cache, loading, error states                                     | D19, D80 (`staleTime`) |
| Tailwind v4             | styling, from design tokens                                                   | D20                    |
| react-i18next           | EN / VI; a missing Vietnamese text is a type error                            | D13, D22               |
| MiniSearch              | typo-tolerant title and artist search, in the browser                         | D23, D43               |
| @tanstack/react-virtual | only the songs on screen are in the DOM                                       | D60                    |
| signalsmith-stretch     | key change: WASM in an AudioWorklet                                           | D57                    |
| Fontsource              | self-hosted fonts                                                             | D55, D66               |
| zod                     | parses everything from outside: env, URL params, lyrics files, `localStorage` | D21                    |

## Styling

- **Memphis look** (D66): paper background with dots, bold black borders, hard offset shadows, bright shapes.
  Brand assets: [`brand-guide/`](../../brand-guide/). Rules: [`visual-design.md`](../../docs/decisions/visual-design.md).
- **Tokens, not colours.** `src/index.css` clears Tailwind's palette and defines our own in `@theme`
  (`bg`, `surface`, `ink`, `accent`, `danger`, the Memphis `pink`, `yellow`, …). So a class like `bg-red-500`
  doesn't exist; only tokens can be used. The lyrics canvas reads the same tokens.
- **Reuse before you style.** Buttons, fields, cards and segments are class strings in
  `src/components/controls.ts` (`primaryButton`, `field`, `card`, …). A new shared look goes there first.
- **Themes** (D54): every token is `light-dark(light, dark)`, so one value covers both themes and the system theme
  needs no script. `public/theme.js` sets a saved light or dark theme before the first paint: no flash.
- **Accessibility:** text tokens keep 4.5:1 contrast in both themes; a dashed focus ring for keyboard users;
  decorative motion stops within 5 s or has a pause setting; reduced motion turns page transitions off.

## Fonts

- **All self-hosted** with Fontsource, no Google Fonts CDN: the CSP stays `font-src 'self'`, visitors' IPs don't
  go to Google, and every font has Vietnamese letters (D55).
- **The page font**, League Spartan (D66), is imported once in `src/main.tsx`.
- **Lyrics fonts** (6 to pick from) load only when picked: each is a dynamic `import()`, so its own CSS chunk
  (`src/player/lyrics/lyrics-fonts.ts`).
- **The canvas waits for the font.** A canvas doesn't redraw when a font arrives, so it calls
  `document.fonts.load` with the lyrics' text (only the needed subsets download) and keeps the old font meanwhile.
  The lyrics are never blank.

## State

| What                                          | Where                                                                    |
| --------------------------------------------- | ------------------------------------------------------------------------ |
| Server data                                   | TanStack Query on top of `api`; each query has its own `staleTime` (D80) |
| Search query, filters                         | the URL, checked with zod (D18, D49)                                     |
| Playback time                                 | the `<audio>` element; read by the canvas loop, never React state        |
| Theme, language, lyrics settings, grid / list | `localStorage` (`ca-ra.*`), parsed; "on this device" (D54, D55, D60)     |

No global state library: the URL, the Query cache and `localStorage` cover it.

## The player

- **One `<audio>` element** plays the instrumental or the original; a switch keeps the time (D42, D71).
- **Key change** (D57): `<audio>` → Web Audio → Signalsmith Stretch node → speakers. Built on the first key
  change, so a song never transposed downloads nothing extra. The sound comes 120 ms late, so the canvas draws
  `currentTime − 120 ms`.
- **Lyrics canvas** (`player/lyrics/lyrics-canvas.tsx`): React renders it once. A `requestAnimationFrame` loop reads
  `audio.currentTime` and draws; a `ResizeObserver` resizes only when the size changes. The timeline and the
  drawing are pure code in [`packages/lyrics-core`](../../packages/lyrics-core).
- Look and layout: [`player-look.md`](../../docs/decisions/player-look.md). Sound:
  [`player-audio.md`](../../docs/decisions/player-audio.md).

## Performance

Budget ([`docs/product.md`](../../docs/product.md)): audio starts in < 3 s on 4G, lyrics in sync within ±100 ms,
60 fps on budget phones, CLS < 0.1.

Measured with 5,000 songs (`/?songs=5000`, production build, 6× CPU slowdown, D60):

| 5,009 songs                 | before     | after    |
| --------------------------- | ---------- | -------- |
| Elements in the page        | 55,184     | 358      |
| First render                | 11.6 s     | 2.0 s    |
| Key press in the search box | 250–650 ms | 24–56 ms |

Each route is its own chunk; the key change code and the lyrics fonts load only when used.

## Security in the browser

- **Strict CSP** in `public/_headers` (D24): scripts only from our origin (plus `'wasm-unsafe-eval'` for the key
  change). `vite preview` sends the same headers, so E2E runs under the real CSP.
- **No `innerHTML`:** search highlighting builds React elements.
- **Only `VITE_*` env vars reach the browser**, and `api.ts` checks them with zod at startup.

## Tests

- **Component tests** next to the code (`*.test.tsx`): Testing Library in jsdom, by role and name. Each file mocks
  `api` with the in-memory fake on its first line (D39).
- **E2E** in `e2e/` (Playwright, production build, D33): player and key change (measures the pitch), search, rooms,
  theme, language, CSP headers. `e2e/supabase/` runs signed-in flows on the real project (D45).
- UI changes: screenshots in both themes and both sizes before "done" ([`AGENTS.md`](../../AGENTS.md#ui)).
