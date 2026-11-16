# D24: Hosting on Cloudflare Pages

- **Status:** decided · 2026-11-13 · how it deploys: D56
- **Tags:** hosting, security
- **Code:** `apps/web/public/_headers`, `apps/web/vite.config.ts` (preview sends the same headers)
- **Related:** D15

## Decision

Deploy the static build to Cloudflare Pages.

## Why

A `_headers` file in the repo sets a real CSP header (a `<meta>` CSP can't set `frame-ancestors`). A live URL to share.

## Rejected

Vercel; local only.

## Consequences

Supabase auth redirect URLs must include the Pages domain.
