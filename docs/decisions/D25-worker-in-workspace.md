# D25: song-worker is a workspace package (launcher only)

- **Status:** decided · 2026-11-13
- **Tags:** worker, structure
- **Code:** `services/song-worker`
- **Related:** D06, D26

## Decision

`services/song-worker` has a `package.json` whose scripts call `conda run …`. Python packages stay in the conda environments.

## Why

Every part of the repo starts the same way, with pnpm.

## Rejected

Python-only README commands.

## Consequences

The GPU PC needs Node and pnpm. Worker script names must not make JS CI need conda.
