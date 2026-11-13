# D27: oxlint and TypeScript 7

- **Status:** decided · 2026-11-13
- **Tags:** tooling, lint
- **Code:** `.oxlintrc.json`, `tsconfig.base.json`
- **Related:** D06b, D34

## Decision

Lint with oxlint (`--type-aware`). Use TypeScript 7.

## Why

Vite's template now ships both. oxlint has everything we need: React hooks and React Compiler rules, jsx-a11y, type-aware rules (`no-floating-promises`, `no-misused-promises`) and `no-restricted-imports` with per-folder overrides.

## Rejected

ESLint + typescript-eslint, which doesn't support TypeScript 7 yet.

## Consequences

—
