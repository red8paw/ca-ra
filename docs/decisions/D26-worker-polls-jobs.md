# D26: The worker polls for jobs

- **Status:** decided · 2026-11-13 · flow updated by D35 (one job per step) and D48 (the worker's design)
- **Tags:** worker, backend
- **Code:** `services/song-worker`
- **Related:** D08, D31

## Decision

Every ~10 s the worker calls `claim_job()`, which claims one job atomically (`FOR UPDATE SKIP LOCKED`). Flow: claim → run pipeline → upload files to the private bucket → song `ready`, job `done` (or `failed` with the error).

## Why

Simple, and survives network drops and a paused free project. A 10 s delay doesn't matter for jobs that take minutes.

## Rejected

Supabase Realtime (push).

## Consequences

The worker uses the service-role key, only in `.env` on the GPU PC. Jobs are created by an admin-only SQL function when a request is approved.
