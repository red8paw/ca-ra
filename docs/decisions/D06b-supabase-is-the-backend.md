# D06b: Supabase is the whole backend; one package talks to it

- **Status:** decided · 2026-11-13
- **Tags:** backend, supabase, architecture, security
- **Code:** `packages/supabase-api`, `.oxlintrc.json`
- **Related:** D28

## Decision

Supabase provides auth, Postgres with RLS, Storage and SQL functions. There is no other API service. Only `packages/supabase-api` may import `@supabase/*` (lint rule).

## Why

Supabase already covers everything the app needs. One package as the only gateway keeps all data access typed, validated and in one place.

## Rejected

A BFF service (`services/api`) for HttpOnly-cookie sessions. We would add it if tokens must not be readable by JavaScript.

## Consequences

See D28 for how `supabase-api` is structured.
