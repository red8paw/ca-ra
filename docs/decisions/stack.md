# Scope and stack

The big choices, one per row. Hosting and deploy below the table.

| ID  | Choice                                                                                                                                                                                                                                                   | Why                                                                                                                                    | Rejected                                             |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| D02 | Frontend first; the backend stays thin, only what the frontend needs.                                                                                                                                                                                    | The goal of v2 is a good, well organised frontend.                                                                                     | Backend and frontend at the same depth.              |
| D03 | v2 is a rewrite. Kept from v1 (`ca-ra-legacy`, reference only): the PRD, the lyrics format, the Python pipeline.                                                                                                                                         | v1 was never validated: many bugs, needless complexity. No "before" app, so performance is shown against a budget (`docs/product.md`). | Migrating v1 module by module.                       |
| D04 | Vite + React SPA, strict TypeScript. All server logic is in Supabase (D06b).                                                                                                                                                                             | The heavy parts run in the browser (audio, AudioWorklet, WASM, canvas). No page needs SEO or SSR.                                      | Next.js App Router (v1).                             |
| D06 | One pnpm workspace: `apps/web`, `packages/lyrics-core`, `packages/supabase-api`, `services/song-worker`, `supabase/`. Packages are TypeScript source, no build step.                                                                                     | Each part has one job and its own tests.                                                                                               | Turborepo (not needed at this size); separate repos. |
| D13 | The UI is in English and Vietnamese.                                                                                                                                                                                                                     | Localisation is part of a real product: catalogs, `Intl`, `lang`, layouts that survive longer text.                                    | English only.                                        |
| D15 | Error tracking (Sentry): deferred. When added: a CSP `connect-src` entry, private source maps, no personal data.                                                                                                                                         | Lowest priority. Replaces v1's analytics and ads, which are cut.                                                                       | AdSense, Mixpanel.                                   |
| D18 | TanStack Router.                                                                                                                                                                                                                                         | Type-safe route and search params; the search query lives in the URL, checked with zod.                                                | React Router.                                        |
| D19 | TanStack Query on top of the `Api`.                                                                                                                                                                                                                      | Caching, dedup, loading and error states; `supabase-api` stays plain typed functions.                                                  | Hand-written fetch hooks.                            |
| D20 | Tailwind v4, tokens as CSS variables in `@theme`. shadcn only for basic primitives.                                                                                                                                                                      | One place for the design tokens (themes: D54).                                                                                         | CSS modules.                                         |
| D22 | react-i18next. Catalogs are TS files: `en.ts` is the source, `vi.ts` is typed `typeof en` (a missing Vietnamese text is a type error); both bundled. Language: the saved choice, then the browser's, then English (`pickLanguage`, no detector library). | The most used option; typed keys (`interface CustomTypeOptions`, declaration merging).                                                 | FormatJS.                                            |
| D25 | `services/song-worker` has a `package.json` whose scripts call `conda run …`; Python packages stay in conda.                                                                                                                                             | Every part of the repo starts with pnpm. Worker script names must not make JS CI need conda.                                           | Python-only README commands.                         |

## D80 · How long each query's data stays fresh (`staleTime`)

- Code: `apps/web/src/songs/songs-query.ts`, `favorites-query.ts`, `player/player-page.tsx`, `player/use-playback.ts`.
- Each query's freshness follows how its data changes; no global default.
  - **5 minutes:** the published songs, one song, the favourites. They change rarely (an admin publishes) or only
    from this tab (the star updates the cache). The default (0) fetched them again on every return to Home and
    every tab focus.
  - **`Infinity`:** data that never changes: signed audio URLs (a refetch would restart the song), a lyrics file
    (D29), a room, a YouTube title.
  - **0 (the default), on purpose:** the profile (a refetch on focus is how a tab learns it was signed out
    elsewhere) and the admin pages (the worker changes them; they also poll while a job runs, D49).
- A mutation still refreshes at once: `invalidateQueries` ignores `staleTime`. Publishing invalidates `["songs"]`
  in the admin's tab. Other users see the song on reload, or on the next refetch trigger (back to Home, tab focus)
  once the list is 5 minutes old: stale data is not refetched by itself.
- **Rejected:** a longer time (users would see new songs even later); a server push (Supabase Realtime) to refresh
  other users at once: new scope for a rare event.
- Claude's recommendation, accepted.

## D24 · Hosting on Cloudflare Pages

- The static build is on Cloudflare Pages. `apps/web/public/_headers` sets the real CSP (a `<meta>` CSP can't set
  `frame-ancestors`); `vite preview` sends the same headers.
- Supabase Auth must allow the Pages URL (Site URL and redirect `https://cara-99y.pages.dev/**`).
- Rejected: Vercel; local only.

## D56 · Deploy from GitHub Actions after every check passes

- Code: `.github/workflows/ci.yml` (`deploy` job).
- On a push to `main`, after `check`, `worker` and `e2e` pass: build `apps/web` with `VITE_API=supabase` and
  `wrangler pages deploy` (an exact version) to the Pages project `cara` (Direct Upload, created by hand once).
- Secrets: `CLOUDFLARE_API_TOKEN` (Cloudflare Pages → Edit only) and `CLOUDFLARE_ACCOUNT_ID`. Production only, no
  preview deploys.
- **Why:** a failing test can never reach the live site, and the whole deploy is in the repo.
- **Rejected:** Cloudflare's Git integration (deploys even when CI fails); deploying by hand; checking the env in
  `vite.config.ts` (Vite can't import `supabase-api`'s raw `.ts` there; `api.ts` checks it at startup instead, D39).
