# Testing

How to write the tests is in [`AGENTS.md`](../../AGENTS.md#tests). This file keeps why, and the traps.

## D32 · Component tests run in jsdom

- Code: `apps/web/vite.config.ts`.
- Vitest + Testing Library in jsdom for unit and component tests: fast feedback. Playwright for critical paths in a
  real browser. jsdom has no canvas or layout: canvas drawing and real layout are tested in E2E; the lyrics timeline
  is pure and needs no DOM.
- **Rejected:** Vitest Browser Mode for component tests.

## D33 · E2E runs against the production build

- Code: `apps/web/playwright.config.ts`. Claude's default, accepted.
- Playwright builds the app and tests `vite preview`, not the dev server: it tests what users get. Chromium only, so
  CI stays fast. Open: WebKit (iOS Safari audio).
- CI runs lint, format check, typecheck, unit and E2E tests.

## D39 · The app imports one `api` module; each test file mocks it

- Code: `apps/web/src/api/api.ts`, `apps/web/vite.config.ts`.
- `api.ts` exports one `api`; the build picks the fake or Supabase with `VITE_API`, and it never changes at runtime.
  Only `pnpm dev` falls back to the fake when `VITE_API` is missing; a build without it stops at startup, so a deploy
  can't ship fake data.
- Each test file mocks it on its first line with `vi.mock(import("../api/api"), …)`. Another user → another file. A
  forced error → `vi.spyOn(api, "method")` in the same file (`restoreMocks: true` removes it after each test). No
  default fake in `setup.ts`.
- **Why:** a direct import is the least code and works outside React (route loaders). Each test file states its Api
  in one line.
- **Rejected:** React context (`ApiProvider`) for a value that never changes; a `setUpMockApi()` helper (`vi.mock`
  is hoisted only at the top level); a default fake swapped per test (hides where the Api comes from).
- **Traps:**
  - A string path that is wrong (`vi.mock("../apii/api")`) fails silently. `import(…)` makes it a type error.
  - Tests in one file share one fake: tests that change data must not depend on order.
  - No `this` in Api implementations: the app passes methods alone (`queryFn: api.listSongs`).
  - A file without `vi.mock` gets the real `api.ts`; Vitest and Playwright pin `VITE_API=fake`, so tests never call
    Supabase by accident.

## D30 · The fake uses CDN URLs for its samples

- Code: `packages/backend-api/src/fake`.
- The fake returns fixed URLs in the public R2 bucket `ca-ra-samples`, through its `r2.dev` link:
  `samples/<youtubeVideoId>/{original,instrumental,vocals}.mp3` and `karaoke.json`, for 2 songs. The bucket holds only
  these 8 files (from `ca-ra-legacy/songs-pipeline/samples`). Checked: CORS `*`, Range requests, right Content-Type.
- **Why:** the same shape as the real signed URLs, and nothing in git. R2 charges no egress; the first home, a public
  Supabase bucket, stopped when Supabase restricted the old project (D81). Sam's decision, 2026-11-25.
- **Known limits:** Cloudflare rate-limits `r2.dev` links and calls them "for development": fine for a demo and CI,
  not for real traffic (that needs our own domain on the bucket).
- The player E2E in CI plays these files: deleting the bucket breaks it. Anyone with the URL can download the 2 songs.
- **Rejected:** committing samples; a script that copies them from v1; a public bucket on the new Supabase project
  (the same egress limit).

## D44 · Generated songs to test search at scale

- Code: `packages/backend-api/src/fake/generate-songs.ts`, `apps/web/src/api/api.ts`.
- `generateSongs(count, seed)`: published songs from a seeded random function (mulberry32) and word lists
  (Vietnamese with accents and `đ`, English), ~1.8 KB of lyrics each, playing the sample (D30). No library.
- `/?songs=n` (0–5000, zod; bad → 0) is read once at startup; only the fake has it. Unit tests use small inline lists.
- **Why:** same seed, same data, stable measurements; no copyright; a URL param works in dev, E2E and live, with no
  rebuild.
- **Rejected:** faker.js (a dependency, no lyrics); a committed JSON (~2 MB, can't regenerate); an env var (a second
  E2E build); a demo route.

## D45 (tests) · E2E sessions and the real project in E2E

- E2E signs in without Google (D16): the test asks the admin API for a magic-link token (`generateLink`) and
  exchanges it with `verifyOtp`. No email is sent, no passwords exist.
- Most E2E runs on the fake (`VITE_FAKE_ROLE=user`, D47). Only the auth/RLS specs use the real project: their own
  users (`e2e-user@ca-ra.test`, `e2e-admin@ca-ra.test`), songs and request, on a second build (`VITE_API=supabase`,
  port 4175) with the real headers. Teardown deletes by YouTube video id.
- **Rejected:** test users with passwords; all E2E against the real project (slow, needs the network).

## D46 · Contract tests on the hosted project

- Code: `packages/backend-api/src/contract.test.ts`, `src/supabase/test-project.ts`, `.github/workflows/ci.yml`.
- **One suite, two backends:** the same tests run on the fake and on the real Supabase `Api`. A second block, real
  only, tests what the `Api` never does: direct table writes, other users' rows, the files Function's RLS check.
  The real `Api` calls the files handlers in-process (D81), with the real RLS and the R2 bucket.
- **The rules** (tests cite the numbers):
  1. Signed out: no table.
  2. Signed out: no admin action, no file.
  3. A user reads only their own profile and can't change their role.
  4. A user sees only published songs.
  5. A user sees only their own requests and requests only as themselves; the same video twice → `conflict`.
  6. A user gets empty admin lists (songs, open requests, jobs), not an error.
  7. Every admin action → `forbidden` for a user.
  8. A user can't update or delete tables directly.
  9. A user reads only the files of published songs.
  10. The admin sees every song, request and job.
  11. Approve: a song + an audio job; no request → `not_found`; already a song → `conflict`.
  12. Save lyrics: published → `conflict`; empty → `invalid_input`; clears the synced lyrics, queues alignment; a job
      already active → `conflict`, nothing saved.
  13. Retry only the current step; one queued or running job per song. Stop fails the active job; none → `conflict`
      (D49).
  14. Publish only from review; unpublish only a published song.
  15. A published song has every file and the lyrics.
  16. A new user gets the role `user`.
  17. Only the secret key calls the worker's functions (D48): signed out, a user and an admin get `42501`.
  18. The worker: a claimed job runs; `complete_job` saves the step's outputs and queues the next missing step
      (audio → lyrics → alignment → review); a missing output → `PT422`; a job that isn't running → `PT409`; a job
      running for over 2 hours is failed by `fail_stale_jobs`, a newer one is not.
  19. Synced lyrics (D51): only for a song in review; a new file each time; the song points only to a
      `karaoke-<time>.json` in its own folder. (Only admins get an upload link, and the server names the file:
      `files-handler.test.ts`.)
  20. Favourites (D53): a user reads and removes only their own; stars only a song they can see (else `forbidden`);
      starring or unstarring twice changes nothing.
  21. Rooms (D62): the host is a member; joining twice changes nothing, an unknown room → `not_found`; a non-member
      reads an empty queue and can't add (`forbidden`); members add published songs only, oldest first, and can't
      set the order; a song once (D74, `conflict`); only the host removes a song; an unpublished song drops out.
- **Same project as the app.** The tests own their rows: three users (`contract-*@ca-ra.test`, kept), the fake's seed
  songs with `[test]` titles and made-up ids (`t-…`), their jobs, requests and dummy files. Each run inserts them
  again and deletes them, and every file it wrote to R2, at the end (only these ids). A crashed run's rows are
  deleted by the next run.
- Runs locally when `.env` has the keys, and in CI with the Supabase and R2 secrets, one run at a time. `service_role` gets table
  grants: this project gives new tables none.
- **Why:** RLS is only proven through the real API, and the fake is only trusted if the same tests pass on both.
- **Known limits:** during a run (~45 s) users can see a `[test]` song: don't push during the demo. A local and a CI
  run at once can collide. With real users, move the tests to their own project or branch.
- **Rejected:** a second project or a Supabase branch; running the real side only locally.
