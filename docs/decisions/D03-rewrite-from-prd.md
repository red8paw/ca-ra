# D03: Rewrite v2 from the PRD

- **Status:** decided · 2026-11-12
- **Tags:** scope
- **Code:** —
- **Related:** D17

## Decision

Write v2 from scratch. Keep only the PRD, the lyrics format and the Python pipeline from v1.

## Why

v1 was never validated: it has many bugs and needless complexity. Refactoring weak code gives weak output. A rewrite means every part is understood and owned.

## Rejected

Migrating v1 module by module.

## Consequences

v1 lives in the `ca-ra-legacy` repo as reference only; no frontend code is copied from it. There is no "before" app, so performance is shown by measurements against a budget (see `docs/product.md`).
