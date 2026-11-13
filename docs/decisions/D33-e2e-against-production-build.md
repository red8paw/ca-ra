# D33: E2E tests run against the production build

- **Status:** accepted (Claude's default) · 2026-11-13
- **Tags:** testing, ci
- **Code:** `apps/web/playwright.config.ts`
- **Related:** D32

## Decision

Playwright builds the app and tests `vite preview`, not the dev server. Chromium only for now. CI runs lint, format check, typecheck, unit and E2E tests.

## Why

Tests what users get. One browser keeps CI fast while the app is small.

## Rejected

Testing the dev server.

## Consequences

WebKit (iOS Safari audio) to consider when the player exists.
