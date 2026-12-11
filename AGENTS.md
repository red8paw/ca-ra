# AGENTS.md

Coding standard for ca-ra: a karaoke web app (Vietnamese + English songs), built as a source-code demo.
Every file must be easy to explain: small, clean and well tested beats big.

## Working with Sam

- Sam decides. Before adding a library or a pattern, give a recommendation with one reason and ask.
- No features, options or abstractions nobody asked for.
- Small slices, small conventional commits (`feat(web): …`, `chore: …`, `test(…): …`), straight on `main`.
- Short sentences, standard terms (English is Sam's second language).

## Decisions

These files are the source of truth. If notes elsewhere disagree, the repo wins.

- Product scope, flows, priorities and the performance budget: [`docs/product.md`](docs/product.md).
- Technical and product decisions: [`docs/decisions/`](docs/decisions/README.md), one file per topic, only what is
  true now.
- Before changing code a decision covers, read it: search `docs/decisions` for the file path or the ID.
  If the change goes against a decision, stop and ask Sam.
- When Sam makes a new decision, add it (next ID) to its topic file in the same commit as the code. A changed
  decision is edited in place; git keeps the history.
- Cite the ID in code comments only where the reason isn't obvious, e.g. `// D06b: …`.

## Commands

```sh
pnpm install            # Node 24 (.node-version), pnpm (packageManager)
pnpm lint               # oxlint --type-aware, then every cited decision ID has a section
pnpm format             # prettier --write .
pnpm typecheck          # tsc in every package
pnpm test               # Vitest in every package
pnpm e2e                # Playwright against the production build of apps/web
pnpm screenshot /path   # light + dark, desktop + phone screenshots of a page (needs pnpm dev)
pnpm dev                # Vite dev server for apps/web (http://localhost:5173)
```

CI (`.github/workflows/ci.yml`) runs lint, format check, typecheck, unit and E2E tests.

## Layout

```
apps/web                   React + Vite SPA
packages/lyrics-core       pure lyrics timeline logic + canvas renderer
packages/backend-api       the only package that talks to Supabase
services/song-library      the main song pipeline, from local .flac files (D83)
services/separation-bench  compare vocal separation models by ear (D82)
services/alignment-bench   time lyrics word by word; song-library's align step runs its flow
services/spotify-playlist  song lists to public Spotify playlists, for a music downloader (D85)
services/karaoke-pack      karaoke videos (.mkv, two audio tracks) into karaoke songs (D87)
supabase/                  schema, RLS policies, SQL functions
docs/                      product, decisions, bench notes, brand (map: docs/README.md)
```

## TypeScript

- **`type`, not `interface`.** Exception: declaration merging (module augmentation such as TanStack Router's
  `Register`), which only works with `interface`. Mark it with
  `// oxlint-disable-next-line typescript/consistent-type-definitions -- declaration merging`.
- **Arrow functions, not `function`.** `const toSong = (row: SongRow): Song => …`. Never `const f = function () {}`.
  Exceptions, where an arrow can't do it: generators (`function*`) and overloads. Classes keep normal methods
  (only when a class is needed, e.g. `class ApiError extends Error`, for `instanceof`).
  Arrows are not hoisted: define helpers before the code that runs them.
- **Function-typed members as properties**, not methods: `getSong: (id: string) => Promise<Song>`.
  (Property style also checks parameters strictly; method style does not.)
- **No `enum`, no `namespace`** (`erasableSyntaxOnly`). Use `as const` arrays and derive the union:
  `const languages = ["en", "vi"] as const; type Language = (typeof languages)[number];`
- Strict mode plus `noUncheckedIndexedAccess`: `arr[i]` is `T | undefined`. Handle it; don't cast it away.
- No `as` casts on data from outside the app. Parse it with zod at the boundary.
- No `any`, and none leaking in from a library: parse it or type it `unknown` first (lint-enforced, D79).
- Generic arrow functions in `.tsx` need a trailing comma: `const first = <T,>(items: T[]) => items[0];`

## Imports and exports (D37)

- **Named exports only.** No `export default`, so never a default import of our code. For libraries, prefer the
  named export when there is one. Exception: tool configs (`*.config.ts`) that the tool reads by default export.
- **No `index.ts` that re-exports.** Import from the file that defines the thing: `from "./mappers"`, never
  `from "."`.
- **Exception:** a package's entry point in `package.json` `"exports"` (`packages/backend-api/src/index.ts`).

## Formatting and lint

- Prettier: `printWidth: 100`, double quotes, semicolons, `trailingComma: "all"`. Don't hand-format.
- oxlint (`.oxlintrc.json`) enforces the rules above plus React hooks, React Compiler rules, jsx-a11y and
  type-aware rules (`no-floating-promises`, `no-misused-promises`). Fix the code; don't disable a rule
  without a `-- reason`.
- Comments explain _why_, not _what_. One line where possible.

## Architecture

- Only `packages/backend-api` may import `@supabase/*` (lint-enforced).
- `backend-api` has three layers:
  - `dto.ts`: zod schemas for rows exactly as PostgREST returns them: one per table, plus one per read model
    (query or view), built with `.pick()` / `.extend()`.
  - `domain.ts`: what the app uses. camelCase, `Date`s, no storage paths. The domain owns the allowed
    values; DTOs reuse them (the domain never imports from DTOs).
  - `mappers.ts`: DTO → domain.
- The app depends on the `Api` type only. Implementations: Supabase (real) and `@ca-ra/backend-api/fake`
  (in-memory, mirrors the RLS rules). Errors are `ApiError` with a `code`; the UI checks `code`, never the
  message.
- Joins happen in the query (embedded select, view or SQL function), not in JavaScript.
- Player: playback time lives in a ref / the audio clock, never in React state per frame. The canvas draws in its
  own `requestAnimationFrame` loop. Resize with a `ResizeObserver`, only when the size changes.

## UI

A change that shows UI is done when it works **and** looks finished. Design target: the Memphis look (D66,
`docs/brand/`, [`visual-design.md`](docs/decisions/visual-design.md)); the player:
[`player-look.md`](docs/decisions/player-look.md).

- Reuse before you style: the classes in `apps/web/src/components/controls.ts` (`primaryButton`, `secondaryButton`,
  `field`, `segment`, …) and the colour tokens in `apps/web/src/index.css`. No one-off borders, paddings
  or colours. A new shared look goes into `controls.ts` (or a token), then into the code.
- Shared, visual-only components (logo, shapes, `Alert`, …) live in `apps/web/src/components/`. They can't import
  the api, React Query or `@ca-ra/backend-api` (lint-enforced, D79).
- One accent (primary) action per view. Every `role="alert"` uses `text-danger`; a success message `text-success`.
- Every state has a look: loading, empty, error, and the long text (a long Vietnamese title).
- Before you say "done":
  1. `pnpm dev`, then `pnpm screenshot /the/path`: light and dark, desktop (1280 px) and phone (390 px), in
     `apps/web/test-results/screenshots/`. Look at all four.
  2. States the URL can't reach (a form filled in, an error): a throwaway Playwright spec
     (`apps/web/e2e/zz-*.spec.ts`, `page.route` to force an error) that screenshots them; delete it after.
  3. Fix what you see, then run the `web-design-guidelines` skill on the changed files.

## Tests

- Unit and component tests: Vitest, next to the code as `*.test.ts(x)`. Components use Testing Library +
  `user-event` in jsdom; query by role and accessible name.
- Prefer table-driven tests (`test.each`) for rules with many cases.
- The app imports `api` from `apps/web/src/api/api.ts` (D39). Each component test file mocks it on its first line:
  `vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "user" }) }));`
  Always `import(…)`, never a string path (a wrong string fails silently). Another user → another file. To force
  an error, `vi.spyOn(api, "method")` in the same file. Tests in one file share the fake: don't depend on order.
- Python (services): pytest, next to the code as `*_test.py`; `pnpm --filter @ca-ra/song-library py:test`.
- E2E: Playwright in `apps/web/e2e`, against the production build. For critical paths and real-browser
  behaviour (canvas, audio).
- No audio files in git.
