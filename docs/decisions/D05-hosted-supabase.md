# D05: Hosted Supabase, not local

- **Status:** decided · 2026-11-12
- **Tags:** backend, supabase
- **Code:** `supabase/`
- **Related:** D16, D17

## Decision

Use a hosted Supabase project.

## Why

Easier to set up than a local Supabase stack.

## Rejected

Local Supabase (better test isolation, more setup).

## Consequences

Schema lives in the repo (D17). E2E tests use dedicated test users. Free projects pause when idle: open the project the day before a demo.
