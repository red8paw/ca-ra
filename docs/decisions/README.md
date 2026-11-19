# Decisions

One file per decision: what we chose, why, what we rejected, and what follows from it.
Product scope, priorities and the performance budget are in [`../product.md`](../product.md).

**Before changing code a decision covers, read that decision.** If the change contradicts it, ask Sam first.
To find one: search this folder for a path, a tag or an ID (code comments cite IDs, e.g. `(D06b)`).

**New decision:** add the next number and a row below. **Changed decision:** set the old one's status to
`superseded by Dxx` and add a new file. Don't rewrite history.

IDs are stable and match Sam's notes, so some numbers are missing (D01, D09 and D11 are about the interview, not the
app).

| ID                                             | Decision                                                                  | Status                                   | Tags                                       |
| ---------------------------------------------- | ------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------ |
| [D02](D02-frontend-first.md)                   | Frontend first, thin backend                                              | decided                                  | scope                                      |
| [D03](D03-rewrite-from-prd.md)                 | Rewrite v2 from the PRD                                                   | decided                                  | scope                                      |
| [D04](D04-vite-react-spa.md)                   | Vite + React SPA, not Next.js                                             | decided                                  | stack, frontend                            |
| [D05](D05-hosted-supabase.md)                  | Hosted Supabase, not local                                                | decided                                  | backend, supabase                          |
| [D06](D06-pnpm-workspace.md)                   | pnpm workspace, split by system type                                      | decided                                  | stack, structure                           |
| [D06b](D06b-supabase-is-the-backend.md)        | Supabase is the whole backend; one package talks to it                    | decided                                  | backend, supabase, architecture, security  |
| [D07](D07-admin-lyric-sync-lowest.md)          | Admin lyric-sync editing: lowest priority                                 | decided · raised by D51                  | scope, admin, lyrics                       |
| [D08](D08-alignment-on-gpu-pc.md)              | The alignment model runs on a local GPU PC                                | decided                                  | worker, testing                            |
| [D10](D10-audio-private-bucket.md)             | Audio: private bucket, signed URLs, never in git                          | decided · URL reuse in D65               | audio, security, storage                   |
| [D13](D13-i18n-en-vi.md)                       | English and Vietnamese UI                                                 | decided                                  | i18n, frontend                             |
| [D14](D14-theme-system.md)                     | One theme, built as a theme system                                        | superseded by D54                        | styling, frontend                          |
| [D15](D15-error-tracking-later.md)             | Error tracking (Sentry) later                                             | deferred                                 | observability                              |
| [D16](D16-google-only-sign-in.md)              | Google-only sign-in; E2E signs in without Google                          | decided · test sign-in in D45            | auth, security, testing                    |
| [D17](D17-fresh-supabase-schema-as-code.md)    | Fresh Supabase project; schema as SQL files                               | decided                                  | backend, supabase                          |
| [D18](D18-tanstack-router.md)                  | TanStack Router                                                           | decided                                  | frontend, routing                          |
| [D19](D19-tanstack-query.md)                   | TanStack Query for server state                                           | decided                                  | frontend, data                             |
| [D20](D20-tailwind-tokens.md)                  | Tailwind v4 with CSS-variable tokens                                      | decided                                  | styling, frontend                          |
| [D21](D21-zod-at-boundaries.md)                | zod at every boundary                                                     | decided                                  | validation, security                       |
| [D22](D22-i18next.md)                          | i18next for translations                                                  | decided                                  | i18n, frontend                             |
| [D23](D23-client-side-search.md)               | Client-side search with MiniSearch                                        | decided · updated by D43                 | search, performance                        |
| [D24](D24-cloudflare-pages.md)                 | Hosting on Cloudflare Pages                                               | decided · deploy in D56                  | hosting, security                          |
| [D25](D25-worker-in-workspace.md)              | song-worker is a workspace package (launcher only)                        | decided                                  | worker, structure                          |
| [D26](D26-worker-polls-jobs.md)                | The worker polls for jobs                                                 | decided · updated by D35, D48            | worker, backend                            |
| [D27](D27-oxlint-typescript-7.md)              | oxlint and TypeScript 7                                                   | decided                                  | tooling, lint                              |
| [D28](D28-supabase-api-dto-domain-fake.md)     | supabase-api: DTOs, domain models, one Api, a fake                        | decided · see D36, D39                   | architecture, supabase-api, data, testing  |
| [D29](D29-lyrics-storage-split.md)             | Synced lyrics in Storage, plain lyrics in Postgres                        | decided · updated by D35                 | lyrics, data, storage, search              |
| [D30](D30-fake-uses-cdn-urls.md)               | The fake Api uses CDN URLs for samples                                    | decided                                  | testing, audio                             |
| [D31](D31-data-model-rules.md)                 | Data model rules                                                          | partly superseded by D35                 | data, auth, security, admin                |
| [D32](D32-component-tests-in-jsdom.md)         | Component tests run in jsdom                                              | decided                                  | testing                                    |
| [D33](D33-e2e-against-production-build.md)     | E2E tests run against the production build                                | accepted (Claude's default)              | testing, ci                                |
| [D34](D34-code-style.md)                       | Code style: Prettier, `type` only, arrow functions only                   | decided                                  | tooling, style                             |
| [D35](D35-song-pipeline.md)                    | Song pipeline: requests, songs, jobs                                      | decided                                  | data, worker, admin, lyrics                |
| [D36](D36-api-and-database-practices.md)       | API shape and database practices                                          | decided                                  | backend, supabase, security, architecture  |
| [D37](D37-named-exports-no-barrels.md)         | Named exports only; no index files that re-export                         | decided                                  | tooling, style, structure                  |
| [D38](D38-file-based-routes.md)                | File-based routes                                                         | decided                                  | frontend, routing, performance             |
| [D39](D39-api-module.md)                       | The app imports one `api` module; each test file mocks it                 | decided                                  | architecture, frontend, testing            |
| [D40](D40-lyrics-format-in-lyrics-core.md)     | The synced lyrics format lives in lyrics-core                             | decided                                  | lyrics, architecture, validation           |
| [D41](D41-highlight-follows-timestamps.md)     | The word highlight follows the JSON timestamps exactly                    | decided · revisit with real data         | lyrics, player                             |
| [D42](D42-switch-audio-source.md)              | The player switches the audio source (demo)                               | decided · D57, D58; no vocals in D71     | audio, player, performance                 |
| [D43](D43-search-two-indexes.md)               | Search: two indexes, one search box                                       | decided · lyrics search in D61           | search, performance, lyrics                |
| [D44](D44-generated-songs.md)                  | Generated songs to test search at scale                                   | decided                                  | search, performance, testing               |
| [D45](D45-auth-slice.md)                       | Auth slice: database first, test sessions, session storage                | decided                                  | auth, security, testing, supabase          |
| [D46](D46-contract-tests-on-hosted-project.md) | Contract tests on the hosted project                                      | decided                                  | testing, supabase, security, ci            |
| [D47](D47-admin-access.md)                     | Admin pages: guarded in the UI and by RLS; the fake signs in as admin     | decided                                  | admin, auth, security, testing             |
| [D48](D48-song-worker.md)                      | The song worker: one loop, models in child processes                      | accepted · audio files updated by D63    | worker, backend, supabase, testing, ci     |
| [D49](D49-admin-job-actions.md)                | Admin song list: filters in the URL, retry and stop from the list         | accepted (Claude's recommendation)       | admin, worker, supabase, frontend          |
| [D50](D50-youtube-thumbnails.md)               | Song thumbnails from YouTube, as a responsive, lazy image                 | accepted (Sam + Claude's recommendation) | frontend, performance, security, images    |
| [D51](D51-retap-timing.md)                     | Fix word timings by re-tapping one line                                   | accepted (Claude's recommendation)       | admin, lyrics, player, supabase, storage   |
| [D52](D52-player-look.md)                      | The player looks like Apple Music's lyrics view                           | decided · controls D69; background D72   | player, frontend, performance, lyrics      |
| [D53](D53-favorites.md)                        | Favourites are a table, private to each user                              | accepted (Claude's recommendation)       | data, supabase, security, frontend         |
| [D54](D54-light-dark-system-theme.md)          | Light, dark and system theme; the player stays dark                       | decided · D66, D67; player in D70        | styling, frontend                          |
| [D55](D55-karaoke-settings.md)                 | Karaoke settings on this device; fonts self-hosted with Fontsource        | decided · Background setting in D72      | player, lyrics, frontend, performance      |
| [D56](D56-deploy-from-ci.md)                   | Deploy from GitHub Actions after every check passes                       | decided                                  | hosting, ci, security                      |
| [D57](D57-pitch-shift.md)                      | Pitch shift with Signalsmith Stretch (WASM in an AudioWorklet)            | decided · Key buttons in D71             | audio, player, performance, security       |
| [D58](D58-autoplay.md)                         | The song starts by itself; a sound switch plays at once                   | decided · not the review player in D77   | audio, player                              |
| [D59](D59-youtube-oembed.md)                   | Video titles and a song guess from YouTube oEmbed, in the admin's browser | decided                                  | admin, frontend, security, validation      |
| [D60](D60-long-lists.md)                       | Long lists: load every song, virtualize the DOM, no paging                | decided · home list built                | performance, frontend, search, data, admin |
| [D61](D61-lyrics-search-deferred.md)           | Lyrics search is deferred; when built, it runs on the server              | decided                                  | search, lyrics, performance, scope         |
| [D62](D62-rooms-and-queue.md)                  | Karaoke rooms: one shared queue, Google sign-in, polling                  | accepted · layout D73; song once in D74  | data, supabase, security, frontend, player |
| [D63](D63-audio-files-aac.md)                  | Audio files: AAC 160 kbps in .m4a, from YouTube's best audio              | decided                                  | audio, worker, storage, performance        |
| [D64](D64-admin-adds-songs.md)                 | The admin adds a song from a YouTube link                                 | accepted (Sam + Claude's recommendation) | admin, frontend, supabase                  |
| [D65](D65-reuse-signed-urls.md)                | Reuse signed URLs, so the browser caches the songs                        | decided                                  | audio, storage, performance, security      |
| [D66](D66-memphis-look.md)                     | The app looks Memphis; the logo is the chicken in any Memphis colour      | decided · player controls in D69         | styling, frontend, brand                   |
| [D67](D67-header-controls.md)                  | Language and theme sit in the header; an Account menu holds the rest      | decided                                  | frontend, i18n, styling                    |
| [D68](D68-room-card-on-home.md)                | Start a room is a card on the home page, not a header button              | decided                                  | frontend, rooms                            |
| [D69](D69-player-chrome-memphis.md)            | The player's controls are Memphis; lyrics and background stay D52         | decided · font and page in D70           | player, frontend, styling, lyrics          |
| [D70](D70-player-follows-theme.md)             | The player follows the theme, on the Memphis paper                        | decided · background in D72              | player, frontend, styling, lyrics          |
| [D71](D71-no-vocals-only-no-key-reset.md)      | The player drops "Vocals only" and the Key Reset button                   | decided                                  | player, audio, frontend                    |
| [D72](D72-song-colour-background.md)           | The player's background: Memphis shapes in the cover's colours            | decided                                  | player, frontend, styling                  |
| [D73](D73-room-layout.md)                      | The room page: the lyrics and a room panel side by side                   | decided                                  | frontend, rooms, player, styling           |
| [D74](D74-queue-song-once.md)                  | A room's queue holds each song once                                       | decided                                  | data, supabase, rooms                      |
| [D75](D75-full-screen-song-only.md)            | Full screen shows the song only                                           | decided                                  | player, frontend, rooms, styling           |
| [D76](D76-lyrics-size-from-canvas.md)          | The lyrics size comes from the canvas's width and height                  | decided                                  | player, lyrics, frontend                   |
| [D77](D77-admin-song-page-layout.md)           | The admin song page: actions in the header; review player plays on click  | decided                                  | admin, frontend, player, styling           |
| [D78](D78-google-name-and-photo.md)            | The signed-in user's Google name and photo: greeting and Account menu     | decided                                  | auth, frontend, security, images           |
