# D37: Named exports only; no index files that re-export

- **Status:** decided · 2026-11-13
- **Tags:** tooling, style, structure
- **Code:** `.oxlintrc.json`, `AGENTS.md`, `packages/supabase-api/package.json`
- **Related:** D27, D34

## Decision

- **Named exports only.** No `export default` in our code, so our code never has a default import.
  Libraries: prefer their named export when they have one (`import { userEvent } from "@testing-library/user-event"`).
- **No `index.ts` files that re-export.** Import from the file that defines the thing.
- **Exception:** a package's entry point listed in `package.json` `"exports"` (`packages/supabase-api/src/index.ts`).
  A subpath entry is a normal file (`"./fake": "./src/fake/fake-api.ts"`).

Lint-enforced: `import/no-default-export`, `oxc/no-barrel-file` (threshold 0), and `no-restricted-imports` for
`"."`, `".."` and `**/index`.

## Why

One name per thing: search and rename find every use, and an import says where the code lives. Re-export files hide
that, can cause import cycles, and make the bundler and Vitest load modules nobody uses.

## Rejected

Default exports for components (each import can pick a different name); `index.ts` per folder.

## Consequences

- Tool configs (`vite.config.ts`, `playwright.config.ts`) keep `export default`: the tools read it. Lint allows it
  for `*.config.ts`.
- Libraries that only have a default export (`@vitejs/plugin-react`) and Vite asset imports stay default imports.
- `React.lazy` needs a default export: use `lazy(() => import("./X").then((m) => ({ default: m.X })))`. TanStack
  Router's lazy routes use a named `Route` export, so this should be rare.
