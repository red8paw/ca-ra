# D40: The synced lyrics format lives in lyrics-core

- **Status:** decided · 2026-11-13
- **Tags:** lyrics, architecture, validation
- **Code:** `packages/lyrics-core/src/synced-lyrics.ts`
- **Related:** D21, D29, D41

## Decision

`packages/lyrics-core` owns the `karaoke.json` format (v2.0, `docs/custom-lyrics-json.md` in `ca-ra-legacy`): the zod
schema, the types inferred from it, the timeline logic and the canvas renderer. `supabase-api` only returns the
file's URL (`syncedLyricsUrl`).

The schema parses only the fields the player uses (`version`, `words`, `lines`); zod drops the rest. It also checks
what the timeline relies on: each line's word range exists, and lines are sorted by start.

## Why

The format and the code that reads it change together. `lyrics-core` stays pure TypeScript, with no backend
dependency, so it is easy to test.

## Rejected

The schema in `supabase-api`'s domain: it would make the pure timeline package depend on the backend package.

## Consequences

- Add a field to the schema when a feature needs it (`breaks` for a countdown, `type` for duets).
- The app fetches `karaoke.json` and parses it with `syncedLyricsSchema` before the player uses it.
