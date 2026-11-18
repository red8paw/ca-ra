# D10: Audio: private bucket, signed URLs, never in git

- **Status:** decided · 2026-11-13 · signed URLs last 24 h and are reused (D65)
- **Tags:** audio, security, storage
- **Code:** `.gitignore`
- **Related:** D29, D30

## Decision

No audio files in git. Songs live in a **private** Storage bucket and are played through short-lived signed URLs, for signed-in users only.

## Why

Authorisation applies to files, not just rows. Audio in git bloats history forever.

## Rejected

A public bucket; audio committed to git.

## Consequences

Phase 1 uses samples the pipeline already processed; phase 2 uses real data in Supabase. The fake `Api` uses CDN URLs (D30).
