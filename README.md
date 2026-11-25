# ca-ra

A karaoke web app for Vietnamese and English songs: search for a song, play the instrumental, and sing with
lyrics that light up word by word on a canvas. Admins approve song requests; a Python worker turns a YouTube video
into an instrumental, a vocals track and word timings.

Scope and priorities: [`docs/product.md`](docs/product.md). Every technical choice, with what we rejected:
[`docs/decisions/`](docs/decisions/README.md) (code comments cite them, e.g. `// D39: …`).

## Features

- **Player:** instrumental + synced lyrics on a canvas, switch to the original sound, **change the key** (−6 to +6
  semitones, WASM in an AudioWorklet, D57), click a line to jump to it, keyboard shortcuts, lock-screen controls
  (Media Session), full screen for a TV, lyrics settings (font, size, alignment, colour, background motion).
- **Search:** typo-tolerant, Vietnamese without accents (`đ → d`), the query in the URL, an ARIA combobox,
  "no results → request this song".
- **Rooms:** start a room, share the link; friends add songs from their phones to one queue, and the host's screen
  plays them (D62).
- **Auth:** Google sign-in; user and admin roles, enforced by Postgres RLS.
- **Admin:** approve requests, follow each song through the pipeline, retry or stop a job, fix title / artist /
  lyrics, re-tap one line's word timings, publish.
- English and Vietnamese UI; light, dark and system theme in a Memphis look (D54, D66); favourites.

## Architecture

```
apps/web               React + Vite SPA (TanStack Router + Query, Tailwind)
packages/lyrics-core   pure lyrics logic: format (zod), timeline, layout, canvas renderer
packages/backend-api   the only package that talks to Supabase: one Api type, two implementations
services/song-worker   Python worker: download → vocal separation → lyrics → alignment
supabase/              SQL migrations: schema, RLS policies, functions
```

```mermaid
flowchart LR
  web[apps/web] --> api[backend-api: Api type]
  api --> real[Supabase Api] --> sb[(Supabase: Postgres + Auth)]
  real -- signs links --> fn[Pages Functions /api/files] --> r2[(R2: song files)]
  api --> fake[fake Api, in memory]
  web --> core[lyrics-core]
  worker[song-worker on a GPU PC] -- polls jobs --> sb
  worker -- uploads files --> r2
```

- **No backend server (D06b).** Supabase is the backend. The browser only reads (plus inserting its own song
  requests); admin writes go through SQL functions that check the role first. Two small Pages Functions sign the
  song files' links (D81).
- **One `Api` type (D28, D39).** The app imports `api` from `apps/web/src/api/api.ts` and never sees Supabase.
  The build picks the real or the fake implementation. Inside `backend-api`: `dto.ts` (zod schemas for raw
  rows) → `mappers.ts` → `domain.ts` (what the app uses).
- **The player renders outside React** (a lesson from v1, in `docs/product.md`). Playback time lives in the
  audio element, not in React state; the canvas draws in its own `requestAnimationFrame` loop and resizes with
  a `ResizeObserver`. React re-renders only when the UI changes (play / pause, a setting).
- **The song pipeline (D35, D48)** is a job queue in Postgres. The worker claims a job, runs its step in a child
  process with a time limit, uploads the files and saves the result. A crash fails only that job.

## Tests

| Level     | Tool                              | What it checks                                                                        | Where                               |
| --------- | --------------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------- |
| Unit      | Vitest, mostly `test.each` tables | pure rules: lyrics timeline, search normalisation, mappers, filters                   | next to the code, `*.test.ts`       |
| Component | Vitest + Testing Library, jsdom   | a page as the user sees it, by role and name; `api` mocked with the fake (D32, D39)   | next to the code, `*.test.tsx`      |
| Contract  | Vitest, hosted Supabase           | one suite runs on the fake **and** the real project: RLS rules hold, the fake matches | `packages/backend-api` (D46)        |
| E2E       | Playwright, production build      | critical paths and real-browser behaviour: canvas, audio, CSP headers                 | `apps/web/e2e` (D33)                |
| E2E, auth | Playwright, hosted Supabase       | signed-out, user and admin flows on the real project                                  | `apps/web/e2e/supabase` (D45, D47)  |
| Worker    | pytest                            | the loop, steps and lyrics conversion, without the models                             | `services/song-worker`, `*_test.py` |

CI (`.github/workflows/ci.yml`) runs lint, format check, typecheck, all of the above. Without the Supabase
secrets (a fork's PR), the hosted tests are skipped. A push to `main` that passes every check deploys to
Cloudflare Pages (D56).

## Security

- **RLS on every table (D36).** Default grants revoked; each rule has a contract test.
- **Audio in a private R2 bucket (D10, D65, D81),** played through signed URLs for published songs only: a Pages
  Function checks RLS with the user's own token, then signs. A URL lasts 24 h and is reused, so the browser can
  cache the song.
- **Strict CSP (D24)** in `apps/web/public/_headers`: scripts only from our origin (plus `'wasm-unsafe-eval'` for
  the key change, D57), connections only to our Supabase project, our R2 bucket and YouTube oEmbed; an E2E test checks it.
- **No `innerHTML`.** Search highlighting builds React elements.
- **zod at every boundary (D21):** env vars, Supabase rows, lyrics files, URL params.
- **Session in localStorage (D45),** the supabase-js default for an SPA; XSS is handled by the points above.
  httpOnly cookies would need server code (rejected in D45).

## Performance budget

Audio starts in < 3 s on 4G · lyrics in sync within ±100 ms · 60 fps on budget phones (6× CPU throttling) ·
CLS < 0.1. See [`docs/product.md`](docs/product.md).

Measured (production build, 6× CPU slowdown, `/?songs=5000`, D60): the home list is virtualized, so it went from
55,184 to 358 elements in the page; a key press in the search box from 250–650 ms to 24–56 ms; the first song shows
in 2.0 s instead of 11.6 s. A song's lyrics stay in sync after a key change: the canvas subtracts the measured
120 ms delay (D57), and an E2E test checks the pitch at the speakers (440 Hz → ~494 Hz at +2).

## Run it

Node 24 (`.node-version`) and pnpm.

```sh
pnpm install
pnpm dev               # http://localhost:5173, on the fake Api (signed in as admin, sample songs)
```

`/?songs=1000` adds generated songs to test search at scale (D44). To use the real project, copy `.env.example`
to `.env`, set `VITE_API=supabase` and fill in the keys. `pnpm dev` doesn't run the Pages Functions, so songs don't
play there: build, put the Functions' 6 variables (D81) in `apps/web/.dev.vars`, then
`pnpm --filter @ca-ra/web exec wrangler pages dev dist`.

```sh
pnpm lint              # oxlint, type-aware
pnpm format            # prettier
pnpm typecheck         # tsc in every package
pnpm test              # Vitest in every package (hosted tests need .env)
pnpm e2e               # Playwright against the production build
pnpm worker            # the song worker: services/song-worker/README.md
```

Coding standard: [`AGENTS.md`](AGENTS.md).
