# D06: pnpm workspace, split by system type

- **Status:** decided · 2026-11-13
- **Tags:** stack, structure
- **Code:** `pnpm-workspace.yaml`
- **Related:** D06b, D25, D26

## Decision

One repo, one pnpm workspace: `apps/web`, `packages/lyrics-core`, `packages/supabase-api`, `services/song-worker`, `supabase/`.

## Why

Each part has one job and its own tests. Packages are used as TypeScript source, with no build step.

## Rejected

Turborepo (not needed at this size); separate repos.

## Consequences

The song pipeline is a **worker**, not an API: it pulls jobs from a table, so nothing reaches the GPU PC from outside (D26).
