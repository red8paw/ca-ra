# Backend and security

Supabase is the whole backend. The data model of songs is in [`song-pipeline.md`](song-pipeline.md); the tests in
[`testing.md`](testing.md).

## D05, D17 · Hosted Supabase; schema as SQL files

- Code: `supabase/`.
- One hosted project (`umlxcrhqrrvvdmbnblhg`, since 2026-11-25: the first one was restricted for egress, D81), new
  for v2: no data from v1. Schema, RLS policies and SQL functions
  are migration files in `supabase/migrations`, written from scratch, so the backend can be re-created with one
  command and the policies can be read in the repo.
- Supabase CLI from Homebrew. Keys in `.env` (git-ignored); the secret key has no `VITE_` prefix.
- A migration must be pushed (`supabase db push`) **before** the code that needs it: CI's contract tests run on the
  hosted project.
- Free projects pause when idle: open the project the day before a demo.
- **Rejected:** local Supabase (better isolation, more setup); v1's data or schema; schema set up in the dashboard.

## D06b · Supabase is the backend; one package talks to it

- Code: `packages/backend-api`, `.oxlintrc.json`.
- Auth, Postgres with RLS and SQL functions. Song files are in R2, behind two small Pages Functions (D81); their
  logic is in `backend-api` too (`./r2`). No other API service. Only `packages/backend-api` may import
  `@supabase/*` (lint rule): all data access is typed, validated and in one place.
- **Rejected:** a BFF service for httpOnly-cookie sessions. Add it only if tokens must not be readable by JavaScript.

## D21 · zod at every boundary

- Outside data is parsed with zod: API rows, router search params, forms, localStorage, oEmbed, `user_metadata`.
  One schema gives the runtime check and the type. No `as` casts on outside data.
- **Rejected:** valibot.

## D28 · backend-api: DTOs, domain, mappers, one Api, a fake

- Code: `packages/backend-api`.
- `dto.ts` (rows as PostgREST returns them), `domain.ts` (what the app uses), `mappers.ts` (DTO → domain). The app
  depends on the `Api` type only. Two implementations: Supabase, and an in-memory fake (`@ca-ra/backend-api/fake`).
  Errors are `ApiError` with a `code`.
- The fake stores rows, parses its seed with the DTO schemas, maps with the same mappers, computes the views in
  `fake/views.ts`, and mirrors the RLS rules and SQL functions. Contract tests (D46) prove it.
- **Why:** the UI depends on an interface, not on Supabase (ports and adapters); database names and nulls stay out of
  the UI; the frontend could be built before the backend.
- **Rejected:** a separate mock package (two packages to keep in sync); MSW (would fake supabase-js internals).

## D36 · API shape and database practices

- **Reads** use tables and views. Admin read models are views with `security_invoker = true` (a plain view bypasses
  RLS). They filter with `is_admin()`, so a user gets an empty list, not an error.
- **Actions** are SQL functions called through RPC (`approve_request`, `update_song_info`, `save_lyrics`,
  `retry_step`, `stop_job`, `publish_song`, `unpublish_song`, `save_synced_lyrics`, room functions). One transaction
  each; rules checked in the database. The client never writes several rows one after another.
- **DTOs follow read models:** one zod schema per table, plus one per query or view, built with `.pick()` /
  `.extend()`.
- **Database:** `timestamptz` for every time; `text` + `check` for statuses; a `check` on the YouTube id format;
  UUID keys (`gen_random_uuid()`), not guessable in URLs; an index on every foreign key; `updated_at` by a trigger.
- **Security:** RLS on every table. Policies are `TO authenticated` plus a row condition with
  `(select auth.uid())`. The admin check is `private.is_admin()` (`security definer`, in a schema the API doesn't
  expose). `UPDATE` policies have both `USING` and `WITH CHECK`.
- **Why:** reads want flexible queries; actions want atomic, validated changes. Rules in the database can't be
  skipped by the browser, and RLS covers files as well as rows.
- **Rejected:** clients writing tables directly for multi-step actions; `bigint` ids (enumerable); Postgres `enum`
  types (harder to change).

## D45 · Clients only read; sessions in localStorage

- Code: `supabase/migrations`, `.env.example`.
- **Clients only read** (plus inserting their own song requests, favourites and queue items). Default grants are
  revoked; admin writes go through `security definer` functions that check `private.is_admin()` first. The Security
  Advisor warns about this (lint 0029): intended, every one checks first.
- Admins are promoted by hand in SQL (`update profiles set role = 'admin' …`).
- **Session storage:** localStorage (the supabase-js default for an SPA). Defence against XSS: no `innerHTML` and a
  strict CSP.
- **Why:** RLS is where the security really holds, so it was built and tested first. httpOnly cookies need server
  code (against D06b).
- **Rejected:** httpOnly cookies via Pages Functions + `@supabase/ssr`; pgTAP (a second test tool, and the fake isn't
  checked).

## D10, D65 · Audio: private bucket, signed URLs, reused for 24 h

- Code: `packages/backend-api/src/supabase/signed-urls.ts`, `supabase-api.ts` (`getPlaybackSources`),
  `src/r2/files-handler.ts`, `.gitignore`.
- No audio in git. Song files are in the **private** R2 bucket `ca-ra-songs`, at `<song id>/<file>` (D81). A user
  gets signed URLs only for files of a published song; the admin also for songs in review.
- Signed URLs last 24 h. `getPlaybackSources` saves each URL in localStorage (`ca-ra.signedUrls.r2`, by path) and reuses
  it while more than 1 h is left. The RLS row query still runs first, every time.
- **Why:** a new URL each time defeated the browser cache, so every replay downloaded the whole song again. With one
  URL, the `ETag` lets the browser reuse its copy or get a 304, and a replay costs no Function request. 1 h left
  still covers a whole song with seeking. (First written for Supabase's egress: 8.85 GB in November 2026, over the
  free 5 GB; R2 has no egress fee.)
- **Known limits:** only replays on the same device are saved. An unpublished song's file can be downloaded with a
  saved URL for up to 24 h (the app itself no longer shows it). Unchecked: Safari's cache of partial audio responses.
- **Rejected:** a public bucket; audio in git; a lower bitrate (only ~20%).

## D81 · Song files in a private Cloudflare R2 bucket

- Code: `packages/backend-api/src/r2/` (export `./r2`), `apps/web/functions/api/files/`, `services/song-worker/api.py`.
- Every song file (audio and word timings) is in the private R2 bucket `ca-ra-songs`, at `<song id>/<file>`. The
  database keeps only the path (D10).
- The worker uploads and downloads with `boto3` and an R2 key limited to this bucket.
- The browser never holds an R2 key. A Pages Function signs links: `/api/files/sign` reads files of songs the user
  can see (RLS, with the user's own token; at most 24 h, D65), and `/api/files/upload` gives an admin a 5-minute link
  for a new `karaoke-<time>.json` that the server names (D51).
- **Why:** Supabase's free plan counts every download as egress (5 GB a month) and restricted the whole organization
  in November 2026. R2 charges no egress. Sam's decision, 2026-11-24.
- **Known limits:** a signed upload link can't limit the file's size or type, and it works more than once: for its 5
  minutes it can replace the file it made, even after the song points to it (admins only).
- **Rejected:** Supabase Pro ($25/month); a public bucket; the Function sending each file itself through the R2
  binding (every seek would count toward 100,000 Function requests a day); one bucket shared with other projects
  (a key could reach their files).
