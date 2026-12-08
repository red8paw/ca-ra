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
  `samples/<folder>/{original,instrumental,vocals}.mp3` and `karaoke.json`, for 2 songs. The bucket holds only
  these 8 files (from `ca-ra-legacy/songs-pipeline/samples`). Checked: CORS `*`, Range requests, right Content-Type.
  Its covers are drawn (`data:` SVGs, `fakeCoverUrl`), one colour per song.
- **Why:** the same shape as the real signed URLs, and nothing in git. Sam's decision, 2026-11-25; the real songs
  moved to the NAS (D81), the samples stayed.
- **Known limits:** Cloudflare rate-limits `r2.dev` links and calls them "for development": fine for a demo and CI,
  not for real traffic.
- The player E2E in CI plays these files: deleting the bucket breaks it. Anyone with the URL can download the 2 songs.
- **Rejected:** committing samples; a script that copies them from v1.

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
- Most E2E runs on the fake (`VITE_FAKE_ROLE=user`, D47). Only the auth, RLS and files specs use the real project:
  their own users (`e2e-user@ca-ra.test`, `e2e-admin@ca-ra.test`) and songs (`XXE2E…`, files on the NAS), on a second
  build (`VITE_API=supabase`, port 4175) served by `wrangler pages dev` with the real headers and Function. Teardown
  deletes the songs by id and the users' rooms.
- **Rejected:** test users with passwords; all E2E against the real project (slow, needs the network).

## D46 · Contract tests on the hosted project

- Code: `packages/backend-api/src/contract.test.ts`, `src/supabase/test-project.ts`, `test-files.ts`,
  `.github/workflows/ci.yml`.
- **One suite, two backends:** the same tests run on the fake and on the real Supabase `Api`. A second block, real
  only, tests what the `Api` never does: direct table writes, other users' rows, the files Function's RLS check.
  The real `Api` calls the files handler in-process (D81), with the real RLS and the NAS.
- **The rules** (tests cite the numbers):
  1. Signed out: no table.
  2. Signed out: no song, no file, no room.
  3. A user reads only their own profile and can't change their role.
  4. A user sees only published songs.
  5. A user can't write songs, profiles, rooms or members directly.
  6. A user reads only the files of published songs.
  7. An admin also reads hidden songs and their files.
  8. A song has a valid ISRC (upper case) and every file and the lyrics.
  9. A new user gets the role `user`.
  10. Favourites (D53): a user reads and removes only their own; stars only a song they can see (else `forbidden`);
      starring or unstarring twice changes nothing.
  11. Rooms (D62): the host is a member; joining twice changes nothing, an unknown room → `not_found`; a non-member
      reads an empty queue and can't add (`forbidden`); members add published songs only, oldest first, and can't
      set the order; a song once (D74, `conflict`); only the host removes a song.
- **Same project as the app.** The tests own their rows: three users (`contract-*@ca-ra.test`, kept) and the fake's
  two seed songs with `[test]` titles and made-up ISRCs (`XXTST…`: "XX" is no country). Each run inserts them again
  and deletes them at the end (only these ids). A crashed run's rows are deleted by the next run.
- **Read-only files:** the test songs' files were uploaded to the NAS once (`test-files.ts`) and the tests only read
  them, with a key that can only read: the NAS can't delete today.
- Runs locally when the root `.env` has the keys, and in CI with the Supabase and S3 secrets, one run at a time.
  `service_role` gets table grants: this project gives new tables none.
- **Why:** RLS is only proven through the real API, and the fake is only trusted if the same tests pass on both.
- **Known limits:** during a run (~45 s) users can see a `[test]` song: don't push during the demo. A local and a CI
  run at once can collide. With real users, move the tests to their own project or branch.
- **Rejected:** a second project or a Supabase branch; running the real side only locally.
