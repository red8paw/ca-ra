# D46: Contract tests on the hosted project

- **Status:** decided · 2026-11-13
- **Tags:** testing, supabase, security, ci
- **Code:** `packages/supabase-api/src/contract.test.ts`, `src/supabase/test-project.ts`,
  `supabase/migrations/20261113170000_service_role_grants.sql`, `.github/workflows/ci.yml`
- **Related:** D28, D36, D45

## Decision

- **One suite, two backends.** `contract.test.ts` runs the same tests on the fake and on the real Supabase `Api`.
  A second block, real only, tests what the `Api` never does: direct table writes, other users' rows, files.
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
  12. Save lyrics: published → `conflict`; empty → `invalid_input`; clears the synced lyrics, queues alignment;
      a job already active → `conflict`, nothing saved.
  13. Retry only the current step; one queued or running job per song. Stop fails the active job; none →
      `conflict` (D49).
  14. Publish only from review; unpublish only a published song.
  15. A published song has every file and the lyrics.
  16. A new user gets the role `user`.
  17. Only the secret key calls the worker's functions (D48): signed out, a user and an admin get `42501`.
  18. The worker: a claimed job runs; `complete_job` saves the step's outputs and queues the next missing step
      (audio → lyrics → alignment → review); a missing output → `PT422`; a job that isn't running → `PT409`; a job running for over 2 hours is failed by
      `fail_stale_jobs`, a newer one is not.
  19. Synced lyrics (D51): only for a song in review; a new file each time; an admin may only add
      `karaoke-*.json` in a song's folder (no overwrite, no audio); the song never points to a missing file.
  20. Favourites (D53): a user reads and removes only their own (another user's unstar leaves theirs); stars only a song they can see (else
      `forbidden`); starring or unstarring twice changes nothing.
  21. Rooms (D62): the host is a member; joining twice changes nothing, an unknown room → `not_found`; a
      non-member reads an empty queue and can't add (`forbidden`); members add published songs only, oldest
      first, and can't set the order; a song once (D74, `conflict`); only the host removes a song; an unpublished
      song drops out of the queue.
- **Same project as the app.** The tests own their rows: three users (`contract-*@ca-ra.test`, kept between
  runs), the fake's five seed songs with `[test]` titles and made-up video ids (`t-…`), their jobs, requests and
  dummy files. Each test inserts them again; the end of the run deletes them. Deletes match these ids only.
- **Where:** locally when `.env` has the keys, and in CI with two GitHub secrets, one run at a time.
- **`service_role` gets table grants.** This project gives new tables no grants; the secret key (tests, and the
  worker later) skips RLS but still needs them.

## Why

RLS is only proven through the real API, and the fake can only be trusted if the same tests pass on both. A second
project would mean twice the keys, secrets and schema pushes, for no gain before real users exist.

## Rejected

- A second Supabase project, or a Supabase branch (not for the current scope).
- Running the real side only locally (the proof would depend on someone running it).

## Consequences

- During a run (about 45 s), users can see a `[test]` song in the list. Don't push during the demo.
- A crashed run leaves test rows; the next run deletes them first.
- A local run and a CI run at the same time can collide. Accepted.
- D45's open point is closed: the fake now returns empty admin lists to users, like the views. Users can read
  the lyrics of published songs (RLS is per row, not per column), and the fake follows.
- Revisit when the app has real users: move the tests to their own project or branch.
