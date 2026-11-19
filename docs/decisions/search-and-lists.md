# Search and long lists

## D23, D43 · Title and artist search in the browser, with MiniSearch

- Code: `apps/web/src/search`.
- One search box. A MiniSearch index of titles and artists, built from `listSongs` on the main thread, queried with
  `useDeferredValue`. Measure before moving it to a Web Worker (`search` is a pure module: a one-file change).
- Vietnamese is folded with a tested `normalise()` (`đ → d`, no accents) as `processTerm`. Prefix search; typo
  tolerance by word length (none under 4 letters, 1 under 8, else 2); title boosted ×2; every word must match (`AND`).
- **"No results → request this song":** a YouTube link or id, read in the browser (`search/youtube-video-id.ts`); the
  database checks the format again.
- **Why:** ~50 KB of index for 1,000 songs; a query takes well under 1 ms, with no round trip.
- **Rejected:** Fuse.js; Postgres full-text search per keystroke; one index with lyrics (titles would wait for every
  lyric).

## D61 · Lyrics search is deferred; when built, it runs on the server

- Not built. Lyrics are ~1.8 KB per song: 5,000 songs would be ~9 MB to download and index on every device. They
  already live in Postgres (`songs.lyrics`), where a search can run.
- To decide when it is built: the query (full-text with `unaccent`, or `pg_trgm`), a debounced call, how results join
  the title results in one box, the fake and contract tests. D44 already generates lyrics for it.
- **Rejected:** a lyrics index in the browser.

## D60 · Long lists: load every song, virtualize the DOM, no paging

- Code: `apps/web/src/songs/song-list.tsx`, `song-view.ts`, `song-view-toggle.tsx`, `apps/web/src/main.tsx`
  (`scrollRestoration`), `apps/web/e2e/song-list.spec.ts`, `supabase-api.ts` (`listSongs`, `listAdminSongs`).
- **Data: every song, no paging,** on the home page and in the admin list. One `listSongs` query (key `["songs"]`)
  serves the list, the search and the favourites row. `gcTime: Infinity`, so Back from the player never finds a short
  "Loading" page.
- **DOM: virtualized** home list (`@tanstack/react-virtual`): only rows on screen are in the DOM. Rows placed by hand
  (`position: absolute`); the first card of a row gives its height; a new view or width gives new row keys.
- **Grid or list:** two icon buttons next to the language filter. Grid: 2, 3 or 4 cards a row (the favourites shelf's
  breakpoints); list: one song a row. Saved on this device (`ca-ra.songView`, zod; else grid).
- **Back returns to the same place:** TanStack Router's `scrollRestoration`; the list has its full height at once
  because the songs come from the cache.
- **Accessibility:** `aria-setsize` / `aria-posinset`; 3 rows of `overscan`, so Tab reaches the next song. Ctrl+F
  finds only rendered songs (the search box covers it).
- **Tests:** component tests give rows a fixed height (no layout in jsdom); E2E checks the DOM stays small at 5,000,
  the last song is reachable, Tab moves past the first screen, and Back returns to the same song.
- **Why:** scope up to 5,000 songs (real catalogue ~30). Search runs in the browser, so it needs every title; paging
  would break it. The data is small (7 columns, ~150 bytes per song). At our size the cost is the DOM, not the data.
- **Measured** (`/?songs=5000`, production build, 6× CPU slowdown, 1280 × 800, grid):

  | 5,009 songs                      | before                 | after                   |
  | -------------------------------- | ---------------------- | ----------------------- |
  | Elements in the page             | 55,184                 | 358                     |
  | Song links in the DOM            | 5,009                  | 24                      |
  | First render (load → first song) | 11.6 s                 | 2.0 s                   |
  | Key press in the search box      | 250–650 ms             | 24–56 ms                |
  | Scrolling 100 px a frame for 3 s | 8 frames (up to 1.1 s) | 101 frames (33 ms each) |

  What is left (~1 s at 6×) is the fake making 9 MB of made-up lyrics; production never pays it.

- **The admin list is not virtualized yet** (at 5,009 songs: 45,208 elements, first render 8.9 s). Later improvement
  (Sam): virtualize it like the home list. Not now: ~30 real songs, and only the admin sees it.
- **Revisit** past ~10,000 songs or a `listSongs` answer over ~500 KB: search in Postgres, keyset pagination,
  `useInfiniteQuery`, and a "Load more" button for keyboard users.
- **Rejected:** server paging (needs server search first: ~two days, worse results); paging the list but searching
  everything (two downloads); rendering in chunks (the DOM still grows); `content-visibility: auto` (a smaller win; the
  fallback).
