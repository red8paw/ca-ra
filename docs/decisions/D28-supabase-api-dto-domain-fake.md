# D28: supabase-api: DTOs, domain models, one Api, a fake

- **Status:** decided · 2026-11-13 · DTOs per read model: D36 · React context superseded by D39
- **Tags:** architecture, supabase-api, data, testing
- **Code:** `packages/supabase-api`
- **Related:** D06b, D19, D21, D29, D30, D31

## Decision

`dto.ts`: zod schemas for rows as PostgREST returns them. `domain.ts`: what the app uses. `mappers.ts`: DTO → domain. The app depends only on the `Api` type, provided through React context. Two implementations: Supabase, and an in-memory fake (`@ca-ra/supabase-api/fake`). Errors are `ApiError` with a `code`.

## Why

The UI depends on an interface, not on Supabase (ports and adapters). Database naming and nulls stay out of the UI. The fake lets the frontend be built and tested before the backend exists.

## Rejected

A separate `supabase-api-mock` package (two packages to keep in sync); MSW (would fake PostgREST URLs and supabase-js internals).

## Consequences

Joins happen in the query (embedded select, view or SQL function), not in JavaScript. The fake stores rows, parses its seed with the DTO schemas, maps with the same mappers and mirrors the RLS rules. The domain owns the allowed values; DTOs reuse them. Build order: shell → player → search → login/roles → admin.
