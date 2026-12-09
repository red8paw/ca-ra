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
- Auth, Postgres with RLS and SQL functions. Song files are on Sam's NAS, behind a small Pages Function (D81); its
  logic is in `backend-api` too (`./files`). No other API service. Only `packages/backend-api` may import
  `@supabase/*` (lint rule): all data access is typed, validated and in one place.
- **Rejected:** a BFF service for httpOnly-cookie sessions. Add it only if tokens must not be readable by JavaScript.

## D21 · zod at every boundary

- Outside data is parsed with zod: API rows, router search params, forms, localStorage, `user_metadata`, env.
  One schema gives the runtime check and the type. No `as` casts on outside data.
- **Rejected:** valibot.

## D28 · backend-api: DTOs, domain, mappers, one Api, a fake

- Code: `packages/backend-api`.
- `dto.ts` (rows as PostgREST returns them), `domain.ts` (what the app uses), `mappers.ts` (DTO → domain). The app
  depends on the `Api` type only. Two implementations: Supabase, and an in-memory fake (`@ca-ra/backend-api/fake`).
  Errors are `ApiError` with a `code`.
- The fake stores rows, parses its seed with the DTO schemas, maps with the same mappers, and mirrors the RLS rules
  and SQL functions. Contract tests (D46) prove it.
- **Why:** the UI depends on an interface, not on Supabase (ports and adapters); database names and nulls stay out of
  the UI; the frontend could be built before the backend.
- **Rejected:** a separate mock package (two packages to keep in sync); MSW (would fake supabase-js internals).

## D36 · API shape and database practices

- **Reads** use tables (and views with `security_invoker = true` when one is needed: a plain view bypasses RLS).
- **Actions** that change several rows are SQL functions called through RPC (`create_room`, `join_room`). One
  transaction each; rules checked in the database. The client never writes several rows one after another.
- **DTOs follow read models:** one zod schema per table, plus one per query or view, built with `.pick()` /
  `.extend()`.
- **Database:** `timestamptz` for every time; `text` + `check` for allowed values; songs keyed by their ISRC (a
  `check` on its format, D35), other rows by UUID (`gen_random_uuid()`), not guessable in URLs; an index on every foreign key; `updated_at` by a trigger.
- **Security:** RLS on every table. Policies are `TO authenticated` plus a row condition with
  `(select auth.uid())`. The admin check is `private.is_admin()` (`security definer`, in a schema the API doesn't
  expose). `UPDATE` policies have both `USING` and `WITH CHECK`.
- **Why:** reads want flexible queries; actions want atomic, validated changes. Rules in the database can't be
  skipped by the browser, and RLS also decides which files a user gets (D81).
- **Rejected:** clients writing tables directly for multi-step actions; `bigint` ids (enumerable); Postgres `enum`
  types (harder to change).

## D45 · Clients only read; sessions in localStorage

- Code: `supabase/migrations`, `.env.example`.
- **Clients only read** (plus their own favourites and queue items). Default grants are revoked; songs are written
  only by `song-library` with the secret key (D35). Room functions are `security definer`; the Security Advisor warns
  about this (lint 0029): intended, each checks the caller.
- Admins are promoted by hand in SQL (`update profiles set role = 'admin' …`).
- **Session storage:** localStorage (the supabase-js default for an SPA). Defence against XSS: no `innerHTML` and a
  strict CSP.
- **Why:** RLS is where the security really holds, so it was built and tested first. httpOnly cookies need server
  code (against D06b).
- **Rejected:** httpOnly cookies via Pages Functions + `@supabase/ssr`; pgTAP (a second test tool, and the fake isn't
  checked).

## D10, D65 · Audio: private bucket, signed URLs, reused for 24 h

- Code: `packages/backend-api/src/supabase/signed-urls.ts`, `supabase-api.ts`, `src/files/files-handler.ts`,
  `.gitignore`.
- No audio in git. Song files are in a **private** bucket on Sam's NAS, at `<ISRC>/<file>` (D81): the folder is the
  song, so one RLS question covers every file. A user gets signed URLs only for files of a published song; an admin
  also for hidden ones.
- Signed URLs last 24 h. The Api saves each URL in localStorage (`ca-ra.signedUrls.nas`, by path) and reuses it while
  more than 1 h is left: the audio and lyrics (`getPlaybackSources`) and the covers (`listSongs`, `getSong`,
  `listQueue`). The RLS row query still runs first, every time.
- **Why:** a new URL each time defeated the browser cache, so every replay downloaded the whole song again. With one
  URL, the `ETag` lets the browser reuse its copy or get a 304, and a replay costs no Function request. 1 h left
  still covers a whole song with seeking. Covers too: the same list shows the same URLs, so no image downloads again.
- **Known limits:** only replays on the same device are saved. An unpublished song's file can be downloaded with a
  saved URL for up to 24 h (the app itself no longer shows it). Unchecked: Safari's cache of partial audio responses.
- **Rejected:** a public bucket; audio in git; a lower bitrate (only ~20%).

## D81 · Song files on Sam's NAS, through the S3 API

- Code: `packages/backend-api/src/files/` (export `./files`), `apps/web/functions/api/files/sign.ts`,
  `apps/web/public/_headers`, `services/song-library` (`upload`).
- Every song file (audio, word timings, cover) is in the private bucket on Sam's NAS (Garage, an S3 API), at
  `<ISRC>/<file>`. The database keeps only the path (D10). `song-library` uploads with a key that can write
  (`services/song-library/.env`).
- The browser never holds a key. A Pages Function, `/api/files/sign`, signs read links (SigV4 in the query, path
  style) for files of songs the user can see (RLS, with the user's own token; 24 h, D65), up to 100 paths a call: a
  page of covers. Its key can only read (Sam's Garage key `ca-ra-web`): `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`,
  `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` in the Pages settings, CI and the root `.env`.
- **CORS** on the bucket allows GET and HEAD from the site, its preview deployments and localhost, and exposes
  `Content-Range` (seeking) and `ETag`. The player reads the cover's pixels (D72), so images need it too.
- **Why:** Sam's decision, 2026-12-08: self-hosted and free; the NAS replaces R2 (v1: tag `v1-youtube-r2`).
- **Known limits:** the NAS must be on and reachable for anyone to sing. Its proxy rejects DELETE today, so nothing
  deletes (the tests only read, D46). A preview deployment works only from the CORS origins above.
- **Open (Sam: later):** the NAS host is behind Cloudflare's proxy, which caches `.jpg` for 4 h and ignores
  `Vary: Origin`. A cover first fetched without CORS is cached without `Access-Control-Allow-Origin`; for up to 4 h
  the player can't read its colours (D72), or the image fails to load. The app always fetches covers with CORS
  (`cover.tsx`), so this needs another client to fetch the URL first. The fix: a Cloudflare Cache Rule, "Bypass
  cache" for `s3.hiennhacohoa.dpdns.org` (zone `hiennhacohoa.dpdns.org`), then purge that host.
- **Rejected:** a public bucket; the Function sending each file itself (every seek would count toward 100,000
  Function requests a day); a separate cover service (the covers are song files, under the same rule).
