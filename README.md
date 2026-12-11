# ca-ra

A karaoke web app for Vietnamese and English songs. Search for a song, play the instrumental, and sing with lyrics
that light up word by word. Live: https://cara-99y.pages.dev

![The player: an instrumental plays and the lyrics light up word by word](docs/screenshots/player.png)

## Run it in one minute

Node 24 (`.node-version`) and pnpm. No keys needed: the app runs on an in-memory fake backend.

```sh
pnpm install
pnpm dev        # http://localhost:5173, signed in as a user, with sample songs
```

## What it does

- **Sing:** instrumental + lyrics on a canvas, switch to the original sound, change the key, full screen for a TV.
- **Find:** search by title or artist, Vietnamese with or without accents.
- **Together:** a room with one shared queue; friends add songs from their phones, the host's screen plays them.
- **Songs:** from Sam's own music library: split, aligned word by word, checked, uploaded (`services/song-library`).

## How it fits together

### Now: self-hosted (since 2026-12-08)

```mermaid
flowchart LR
  web[apps/web<br>React SPA, Cloudflare Pages] --> api[backend-api<br>one Api type]
  api --> sb[(Supabase<br>Postgres + Auth)]
  api --> fn[Pages Function<br>signs file links] --> nas[("Sam's NAS<br>Garage, S3 API")]
  web -- plays signed links --> nas
  flac[(Music library<br>.flac files)] --> lib[song-library<br>Python, GPU PC]
  lib -- uploads files --> nas
  lib -- publishes songs --> sb
  pack[karaoke-pack<br>.mkv karaoke videos] -. upload not decided yet .-> nas
```

- **Song files** are in a private bucket on Sam's NAS. The browser never holds a key: a Pages Function checks with
  RLS that the user can see the song, then signs a read link for 24 h (D81).
- **A song's life:** a `.flac` in Sam's music library → `song-library` splits the vocals, gets the lyrics right
  (with Claude) and times every word → a song the aligner is sure of goes to the NAS and into Supabase → users
  play it (D83). `karaoke-pack` does the same for karaoke videos, from their own two audio tracks (D87).
- **Free, with one limit:** the NAS must be on for anyone to sing. To set one up and check it reads:
  [`docs/self-host.md`](docs/self-host.md).

### Before: v1 on Cloudflare R2 (tag `v1-youtube-r2`)

```mermaid
flowchart LR
  web[apps/web<br>React SPA] --> api[backend-api<br>one Api type]
  api --> sb[(Supabase<br>Postgres + Auth)]
  api --> fn[Pages Functions<br>sign file links] --> r2[(R2<br>song files)]
  worker[song-worker<br>Python, GPU PC] -- claims jobs --> sb
  worker -- uploads files --> r2
```

- **A song's life:** a user requests a YouTube video → an admin approves → the worker downloads it, splits the
  vocals, finds the lyrics and times every word → the admin checks and publishes → users play it.
- **Replaced** because self-hosted is free (D81), and songs now come from Sam's own library, not YouTube. Only
  the fake's 2 sample songs are still on R2 (D30).

### In both

1. **No backend server.** Supabase is the backend; Postgres RLS decides who can read and write what.
2. **The app sees one `Api` type**, never Supabase. It has two implementations: the real one and an in-memory
   fake (for `pnpm dev` and tests).
3. **The player draws outside React.** Playback time lives in the audio element; the canvas has its own animation
   loop, so React does not re-render 60 times a second.

## Where things are

| Folder                      | What                                                 | Start reading at                                   |
| --------------------------- | ---------------------------------------------------- | -------------------------------------------------- |
| `apps/web`                  | React + Vite SPA (TanStack Router + Query, Tailwind) | [`README.md`](apps/web/README.md)                  |
| `apps/web/functions`        | Cloudflare Pages Functions: sign links to song files | `api/files/sign.ts`                                |
| `packages/backend-api`      | the only package that talks to Supabase              | `src/api.ts`, then `dto` → `mappers` → `domain`    |
| `packages/lyrics-core`      | pure lyrics logic: format, timeline, canvas renderer | `src/timeline.ts`                                  |
| `services/song-library`     | Python pipeline: split → lyrics → align → upload     | [`README.md`](services/song-library/README.md)     |
| `services/separation-bench` | Compare vocal separation models by ear               | [`README.md`](services/separation-bench/README.md) |
| `services/alignment-bench`  | Time lyrics word by word; song-library's `align`     | [`README.md`](services/alignment-bench/README.md)  |
| `services/spotify-playlist` | Song lists to Spotify playlists, for a downloader    | [`README.md`](services/spotify-playlist/README.md) |
| `supabase/migrations`       | schema, RLS policies, SQL functions                  |                                                    |
| `docs`                      | product, decisions, bench notes, brand               | [`README.md`](docs/README.md)                      |

## Quality

- **Tests:** Vitest unit and component tests next to the code; contract tests that run the same suite on the fake
  and on the real Supabase project; Playwright E2E against the production build; pytest for the Python services.
- **CI** runs lint, format, typecheck and all tests. A green push to `main` deploys to Cloudflare Pages.
- **Security:** RLS on every table, song files in a private bucket behind signed links, a strict CSP, zod at
  every boundary.

```sh
pnpm lint && pnpm typecheck && pnpm test && pnpm e2e
```

## Go deeper

- [`apps/web/README.md`](apps/web/README.md): the frontend: libraries, styling, fonts, state, player, performance.
- [`docs/README.md`](docs/README.md): a map of the docs.
- [`docs/product.md`](docs/product.md): scope, priorities, performance budget, lessons from v1.
- [`docs/decisions/`](docs/decisions/README.md): every technical choice and what we rejected. Code comments cite
  them by ID, e.g. `// D39: …`.
- [`AGENTS.md`](AGENTS.md): the coding standard and all commands.
- Run against the real Supabase project: copy `.env.example` to `.env`, set `VITE_API=supabase`, fill in the keys.
  `pnpm dev` doesn't run the Pages Functions, so songs don't play there: build, put the Functions' variables (D81)
  in `apps/web/.dev.vars`, then `pnpm --filter @ca-ra/web exec wrangler pages dev dist`.
