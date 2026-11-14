# D45: Auth slice: database first, test sessions, session storage

- **Status:** decided · 2026-11-13
- **Tags:** auth, security, testing, supabase
- **Code:** `supabase/migrations`, `.env.example`
- **Related:** D05, D10, D16, D17, D24, D36

## Decision

- **Order:** SQL schema + RLS first, then the real Supabase `Api` with contract tests, then the sign-in UI,
  then CSP, then E2E for signed-out / user / admin.
- **Project:** the existing hosted project (`mplwdhfrjjnurtzhckdx`). Song files go into a new **private** bucket
  `songs`, at `songs/<song id>/<file>`. The public `samples` bucket stays for the fake only (D30).
- **Clients only read** (plus inserting their own song requests). Default Supabase grants are revoked; admin
  writes go through `security definer` functions that check `private.is_admin()` first.
- **RLS tests are contract tests:** one Vitest suite runs on the fake and on the real Supabase `Api`.
- **E2E sessions (D16):** the test asks the admin API for a magic-link token (`generateLink`) and exchanges it with
  `verifyOtp`. No email is sent and no passwords exist. The email provider is on; the UI shows only Google.
- **Session storage:** localStorage (the supabase-js default for an SPA). Defence against XSS: no `innerHTML`
  and a strict CSP.
- **Real Supabase in E2E:** only the auth/RLS specs. The other E2E tests stay on the fake.
  The auth specs have their own users (`e2e-user@ca-ra.test`, `e2e-admin@ca-ra.test`), songs and request, apart
  from the contract tests' rows (D46), and run on a second build (`VITE_API=supabase`, port 4175) under the real
  headers. Teardown deletes by YouTube video id: the admin spec's approval creates a song with a new id.
- **CLI:** Supabase CLI from Homebrew. Keys in `.env` (git-ignored); the secret key has no `VITE_` prefix.

## Why

RLS is where the security really holds, so it is built and tested first. Contract tests prove the RLS through the
real API and that the fake mirrors it, with one test tool. httpOnly cookies would need server code, against D06b.

## Rejected

- UI first (the real security would come last).
- Test users with passwords.
- httpOnly cookies via Pages Functions + `@supabase/ssr`.
- pgTAP (a second test tool; the fake isn't checked).
- All E2E tests against the real project (slower, network-dependent).
- A new project; songs in a folder of the public `samples` bucket (against D10).

## Consequences

- Admin read models filter with `is_admin()`, so a user gets an empty list, not an error. The fake matches (D46).
- The Security Advisor warns that signed-in users can execute the `security definer` admin actions (lint 0029).
  That is intended: they are the only write path, and each checks `is_admin()` first (contract tests).
- Admins are promoted by hand in SQL (`update profiles set role = 'admin' …`).
- The worker functions (`claim_job`, `complete_job`, `fail_job`, D36) come with the worker.
