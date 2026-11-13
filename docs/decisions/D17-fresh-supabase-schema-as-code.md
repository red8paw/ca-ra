# D17: Fresh Supabase project; schema as SQL files

- **Status:** decided · 2026-11-13
- **Tags:** backend, supabase
- **Code:** `supabase/`
- **Related:** D05, D31

## Decision

A new Supabase project. No data migrated from v1. Schema, RLS policies and SQL functions are SQL migration files in `supabase/`, written from scratch.

## Why

v1 data is noise. RLS policies must be readable in the repo, and the backend must be re-creatable with one command.

## Rejected

Migrating v1 data; reusing v1's `0001_initial.sql`; setting up the schema in the dashboard.

## Consequences

Generated DB types go into `packages/supabase-api`.
