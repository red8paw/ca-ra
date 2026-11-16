# D23: Client-side search with MiniSearch

- **Status:** decided · 2026-11-13 · lyrics search: D61 (on the server)
- **Tags:** search, performance
- **Code:** `apps/web/src/search`
- **Related:** D29, D43

## Decision

Search runs in the browser with MiniSearch, on the main thread with `useDeferredValue`. Measure before adding a Web Worker.

## Why

With a few hundred songs a query takes well under 1 ms. A tested `normalise()` (đ → d, strip accents) plugs in as `processTerm`. `search` is a pure module, so moving it to a worker is a one-file change.

## Rejected

Fuse.js; Postgres full-text search (a network round trip per keystroke).

## Consequences

Lyrics would make the index about 10× bigger, so lyrics search runs on the server instead (D61).
