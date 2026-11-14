# D07: Admin lyric-sync editing: lowest priority

- **Status:** decided, lowest priority · 2026-11-13 · raised by D51 (Sam, 2026-11-14): re-tap a line
- **Tags:** scope, admin, lyrics
- **Code:** —
- **Related:** D29

## Decision

An admin page to adjust lyric timings is wanted, but built last, if at all.

## Why

Good feature, but not needed for the core flows.

## Rejected

—

## Consequences

If built, it uploads a new lyrics file version (D29).

- The admin saves the plain lyrics and the synced lyrics file together. Unlike `save_lyrics`, this queues no
  alignment job (2026-11-13).
- The database part comes with the feature, as a new migration: a `save_synced_lyrics` action and a rule that lets
  admins upload into `songs/<song id>/` (D45).
