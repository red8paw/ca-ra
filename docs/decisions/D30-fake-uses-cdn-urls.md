# D30: The fake Api uses CDN URLs for samples

- **Status:** decided · 2026-11-13
- **Tags:** testing, audio
- **Code:** `packages/supabase-api/src/fake`
- **Related:** D10, D28

## Decision

The fake returns fixed CDN URLs for 1–2 sample songs (audio + synced lyrics).

## Why

Same shape as the real `Api`, which returns signed URLs. Nothing goes into git.

## Rejected

Committing samples; a script that copies them from v1.

## Consequences

Placeholder URLs until the samples are uploaded. Open: a player E2E test in CI would depend on that CDN.
