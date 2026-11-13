# D19: TanStack Query for server state

- **Status:** decided · 2026-11-13
- **Tags:** frontend, data
- **Code:** `apps/web/src/main.tsx`, `apps/web/src/api`
- **Related:** D28

## Decision

TanStack Query on top of the `Api` from `packages/supabase-api`.

## Why

Caching, request dedup, loading and error states. `supabase-api` stays plain typed functions.

## Rejected

Hand-written fetch hooks.

## Consequences

—
