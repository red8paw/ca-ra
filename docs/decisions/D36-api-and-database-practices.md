# D36: API shape and database practices

- **Status:** decided · 2026-11-13
- **Tags:** backend, supabase, security, architecture
- **Code:** `packages/supabase-api`, `supabase/` (when written)
- **Related:** D06b, D17, D21, D26, D28, D35

## Decision

**API shape (PostgREST):**

- **Reads** use tables and views. Admin read models are views with `security_invoker = true` (a plain view
  bypasses RLS).
- **Actions** are SQL functions called through RPC: `approve_request`, `update_song_info`, `save_lyrics`,
  `retry_step`, `publish_song`, `unpublish_song`. One transaction each; rules are checked in the database. The
  client never writes several rows one after another.
- **The worker** has its own functions: `claim_job` (`FOR UPDATE SKIP LOCKED`), `complete_job` (writes the step's
  outputs and queues the next missing step), `fail_job`.
- **DTOs follow read models**, not only tables: one zod schema per table, plus one per query or view
  (`publishedSongRowSchema`, `adminSongRowSchema`, …), built with `.pick()` / `.extend()`.

**Database:**

- `timestamptz` for every time; `text` + `check` for statuses (easy to extend); `check` on the YouTube id format.
- UUID primary keys (`uuidv7()` if the project runs Postgres 18, else `gen_random_uuid()`): ids in URLs are not
  guessable.
- An index on every foreign key; `updated_at` kept by a trigger.

**Security:**

- RLS on every table. Policies are `TO authenticated` **plus** a row condition, with `(select auth.uid())` so it is
  evaluated once per query.
- The admin check is `private.is_admin()`: `security definer` in a schema the API doesn't expose.
- `UPDATE` policies have both `USING` and `WITH CHECK`.
- Storage: a private bucket; a user can sign URLs only for files of a published song; the admin also for songs in
  review.
- The worker's service-role key lives only on the GPU PC.

## Why

Reads and actions have different needs: reads want flexible, cacheable queries; actions want atomic, validated state
changes. Keeping rules in the database means the browser can't skip them, and RLS covers files as well as rows.

## Rejected

- Clients writing tables directly for multi-step actions (partial writes, rules duplicated in the UI).
- `bigint` identity ids (enumerable in URLs).
- Postgres `enum` types for statuses (harder to change than `text` + `check`).

## Consequences

The fake (`@ca-ra/supabase-api/fake`) mirrors this: it stores table rows, computes the views in `fake/views.ts`, and
applies the same rules as the RLS policies and SQL functions.
