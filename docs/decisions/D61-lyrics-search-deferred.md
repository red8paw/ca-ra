# D61: Lyrics search is deferred; when built, it runs on the server

- **Status:** decided (Sam, 2026-11-16) · not built
- **Tags:** search, lyrics, performance, scope
- **Code:** none yet (`songs.lyrics` in Postgres, D29)
- **Related:** D23, D29, D43, D60

## Decision

1. **Not now.** The search box searches titles and artists only (D23, D43).
2. **When it is built, lyrics search runs on the server** (Supabase), not in the browser. This replaces the
   lyrics part of D43 (a second index, downloaded and built in the browser).

## Why

- **Too heavy for the client:** lyrics are about 1.8 KB per song (D29), so 5,000 songs are about 9 MB of text to
  download and index in the browser, on every device, for a feature most searches don't need. Titles and artists
  are about 150 bytes per song (D60), which is why they stay in the browser.
- **Lyrics already live in Postgres** (`songs.lyrics`, D29), where a search can run next to the data.
- **Not before the demo:** it adds a new path through the architecture (an Api call per query, the fake, contract
  tests, a second result group). Doing it now would change too much at once.

## Rejected

- **A lyrics index in the browser** (D43's plan): the download and the index build grow with the catalogue.

## Consequences

- D43 now covers title and artist search, and "no results → request this song".
- To decide when it is built: the query (Postgres full-text search with `unaccent`, or `pg_trgm` for typos), a
  debounced call per query, how results join the title results in one box, and the fake and contract tests.
