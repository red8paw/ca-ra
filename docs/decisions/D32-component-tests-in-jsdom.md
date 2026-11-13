# D32: Component tests run in jsdom

- **Status:** decided · 2026-11-13
- **Tags:** testing
- **Code:** `apps/web/vite.config.ts`
- **Related:** D33

## Decision

Vitest + Testing Library in jsdom for unit and component tests. Playwright for critical paths in a real browser.

## Why

Component tests are unit tests: they must be fast for a quick feedback loop. Canvas, audio and critical flows are covered by E2E.

## Rejected

Vitest Browser Mode for component tests.

## Consequences

jsdom has no canvas: canvas drawing is tested in Playwright; lyrics timeline logic is pure and needs no DOM.
