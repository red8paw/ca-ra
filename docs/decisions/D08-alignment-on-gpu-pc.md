# D08: The alignment model runs on a local GPU PC

- **Status:** decided · 2026-11-12
- **Tags:** worker, testing
- **Code:** `services/song-worker`
- **Related:** D25, D26, D28

## Decision

Vocal separation and lyric alignment run on Sam's GPU PC. The frontend never calls the model.

## Why

The model needs a GPU. Tests and CI must not depend on it.

## Rejected

Running the model in the browser.

## Consequences

Job status is shown in the admin UI (request → processing → ready). Tests use the fake `Api`.
