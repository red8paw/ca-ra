# D14: One theme, built as a theme system

- **Status:** superseded by D54 · 2026-11-13
- **Tags:** styling, frontend
- **Code:** `apps/web/src/index.css`
- **Related:** D20

## Decision

Ship one theme, but build it from design tokens (CSS variables), so a second theme is only new values.

## Why

Keeps the design consistent and themeable without building theme features nobody asked for.

## Rejected

Theme presets stored in the database (from the v1 PRD).

## Consequences

Tokens live in Tailwind's `@theme` (D20).
