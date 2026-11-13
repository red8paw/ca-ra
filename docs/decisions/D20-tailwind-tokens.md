# D20: Tailwind v4 with CSS-variable tokens

- **Status:** decided · 2026-11-13
- **Tags:** styling, frontend
- **Code:** `apps/web/src/index.css`
- **Related:** D14

## Decision

Tailwind v4. Design tokens are CSS variables in `@theme`. shadcn only for basic primitives.

## Why

Fits the theme system (D14). Primitives give accessible basics for free.

## Rejected

CSS modules.

## Consequences

The search combobox is built by hand.
