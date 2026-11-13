# D18: TanStack Router

- **Status:** decided · 2026-11-13
- **Tags:** frontend, routing
- **Code:** `apps/web/src/main.tsx`, `apps/web/src/routes`
- **Related:** D21, D23, D38

## Decision

Routing with TanStack Router.

## Why

Type-safe route params and search params. The search query lives in the URL, validated with zod.

## Rejected

React Router.

## Consequences

Router types are registered with `interface Register` (declaration merging: the allowed exception to the `type` rule, see AGENTS.md).
