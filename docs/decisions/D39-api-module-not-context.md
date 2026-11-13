# D39: The app imports one `api` module, not a React context

- **Status:** decided · 2026-11-13
- **Tags:** architecture, frontend, testing
- **Code:** `apps/web/src/api/api.ts`, `apps/web/vite.config.ts`
- **Related:** D19, D28 (replaces its "provided through React context")

## Decision

`apps/web/src/api/api.ts` exports one `api`. Code imports it directly. The build picks the implementation (fake or
Supabase) with an env variable; the Api never changes at runtime.

## Why

Only the build needs to switch the Api. A direct import is the least code, works outside React (route loaders,
plain functions), and each test file shows its own setup: no `vi.mock` means the default fake.

## Rejected

React context (`ApiProvider` + `useApi`): a fresh fake per test without module mocking, but a provider for a value
that never changes.

## Consequences

- Error tests: `vi.spyOn(api, "listSongs").mockRejectedValue(…)`. Vitest `restoreMocks: true` removes the spies.
- A different user for a whole file: `vi.mock("../api/api", () => ({ api: createFakeApi({ signedInAs: "admin" }) }))`.
  User and admin cases go in separate files.
- Tests in one file share one fake. Tests that change data (admin) need a reset in `beforeEach`.
- When the `VITE_API` switch arrives, the Vitest config pins it to the fake, so component tests never call Supabase.
