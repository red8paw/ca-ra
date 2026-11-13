# D21: zod at every boundary

- **Status:** decided · 2026-11-13
- **Tags:** validation, security
- **Code:** `packages/supabase-api/src/dto.ts`
- **Related:** D18, D28

## Decision

Validate outside data with zod: API rows, router search params, forms.

## Why

One schema gives both the runtime check and the type (`z.infer`). No `as` casts on outside data.

## Rejected

valibot.

## Consequences

—
