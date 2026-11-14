# D39: The app imports one `api` module; each test file mocks it

- **Status:** decided · 2026-11-13
- **Tags:** architecture, frontend, testing
- **Code:** `apps/web/src/api/api.ts`, `apps/web/vite.config.ts`
- **Related:** D19, D28

## Decision

`apps/web/src/api/api.ts` exports one `api`. App code imports it directly. The build picks the implementation (fake
or Supabase) with an env variable; the Api never changes at runtime. Only `pnpm dev` falls back to the fake when
`VITE_API` is missing; a build without it stops at startup, so a deploy can't ship fake data by mistake (2026-11-14).

Component tests:

1. Each test file declares its fake on its first line, with `import(…)`, never a string path:
   `vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "user" }) }));`
2. Another Api (another user, signed out) → another test file. No default fake in `setup.ts`, unless about 90% of
   test files end up using the same one (then with a clear comment).
3. A forced error is the same Api with one broken method: `vi.spyOn(api, "listSongs").mockRejectedValue(…)` in the
   same file. Vitest `restoreMocks: true` removes the spy after each test.

## Why

Only the build needs to switch the Api. A direct import is the least code and works outside React (route loaders,
plain functions). Each test file states its Api in one line, so a test explains itself.

## Rejected

- React context (`ApiProvider` + `useApi`): a provider for a value that never changes.
- A helper like `setUpMockApi(…)`: Vitest only hoists `vi.mock` written at the top level of the test file; inside a
  function it is an error.
- A default fake in `setup.ts` swapped per test: hides where a test's Api comes from.

## Traps

- **Wrong path:** `vi.mock("../apii/api", …)` with a string fails silently and the real module is used.
  `vi.mock(import("../api/api"), …)` makes a wrong path or a wrong `{ api }` shape a type error, and renames update it.
- **Shared state:** tests in one file share one fake. Tests that change data (admin) must not depend on test order:
  check only their own song, or use one file per flow.
- **No `this` in Api implementations:** the app passes methods without their object (`queryFn: api.listSongs`).
  `createFakeApi` returns arrow functions; `createSupabaseApi` must too.
- **No mock = the app's module:** a test file without `vi.mock` gets the real `api.ts`. The Vitest config pins
  `VITE_API=fake`, so tests never call Supabase. Playwright pins it too (E2E runs on the fake, D45).
