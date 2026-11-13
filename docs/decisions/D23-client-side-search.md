# D23: Client-side search with MiniSearch

- **Status:** decided · revisit when building search · 2026-11-13
- **Tags:** search, performance
- **Code:** —
- **Related:** D29

## Decision

Search runs in the browser with MiniSearch, on the main thread with `useDeferredValue`. Measure before adding a Web Worker.

## Why

With a few hundred songs a query takes well under 1 ms. A tested `normalise()` (đ → d, strip accents) plugs in as `processTerm`. `search` is a pure module, so moving it to a worker is a one-file change.

## Rejected

Fuse.js; Postgres full-text search (a network round trip per keystroke).

## Consequences

Revisit: lyrics search (D29) makes the index about 10× bigger, which may justify a worker, or Postgres full-text search for lyrics.
