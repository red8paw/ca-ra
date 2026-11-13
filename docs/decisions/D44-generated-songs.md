# D44: Generated songs to test search at scale

- **Status:** decided · 2026-11-13
- **Tags:** search, performance, testing
- **Code:** `packages/supabase-api/src/fake/generate-songs.ts`, `apps/web/src/api/api.ts`
- **Related:** D23, D30, D43

## Decision

`generateSongs(count, seed)` makes published song rows from a seeded random function (mulberry32) and word lists
(Vietnamese with accents and `đ`, English, artist names). Each song has about 1.8 KB of lyrics (the D29 median) and
plays the published sample (D30). No library.

- `createFakeApi({ generatedSongs: n })` adds them after the seed.
- The app reads `/?songs=n` once at startup (0–5000, zod; a bad value means 0). Only the fake has it.
- Unit tests use small inline lists; the generated songs are for scale: ranking in noise, timing, the demo.

## Why

Same seed, same data: tests and measurements are stable. Made-up words: no copyright, nothing big in git. The real
seed songs share words with the generated ones, so a test can check that the right song still ranks first.

A URL param works in dev, in the production build (E2E) and live in the interview, without a rebuild.

## Rejected

- faker.js: a new dependency, and it has no lyrics.
- A committed JSON file (~2 MB, made once): can't be regenerated.
- An env var: a restart to switch, and a second production build for E2E.
- A demo route: it would change the running fake with a method outside the `Api`, and a reload loses the songs.

## Consequences

- First measurement (2026-11-13, production build, 6× CPU slowdown, typing "son tung" with 1009 songs): the title
  index builds in ~6 ms (jsdom). Each key press took 40–100 ms because the home page re-rendered `SongList`
  (1009 links). With `memo` on `SongList`: 16 ms (one frame).
