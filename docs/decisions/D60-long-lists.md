# D60: Long lists: load every song, virtualize the DOM, no paging

- **Status:** decided (Sam, 2026-11-16) · home list built 2026-11-16
- **Tags:** performance, frontend, search, data, admin
- **Code:** `apps/web/src/songs/song-list.tsx`, `apps/web/src/songs/song-view.ts`,
  `apps/web/src/songs/song-view-toggle.tsx`, `apps/web/src/main.tsx` (`scrollRestoration`),
  `apps/web/e2e/song-list.spec.ts`, `apps/web/src/admin/admin-song-list.tsx`,
  `packages/supabase-api/src/supabase/supabase-api.ts` (`listSongs`, `listAdminSongs`)
- **Related:** D23, D29, D43, D44, D49

## Decision

A long list has two separate problems: how much **data** we download, and how much **DOM** we render.

1. **Data: load every song, no paging,** on the home page and in the admin song list. One `listSongs` request
   (TanStack Query key `["songs"]`) serves the home list, the search box and the favourites row.
2. **DOM: virtualize** the home song list with TanStack Virtual (`@tanstack/react-virtual`): only the rows on
   screen are in the DOM, whatever the number of songs. Rows of cards; the number of columns comes from the
   container's width. The admin list gets the same treatment only if a measurement shows it needs it.
3. **Grid or list:** two icon buttons next to the language filter. The grid has 2, 3 or 4 cards in a row (the
   favourites shelf's breakpoints, so its cards match a row); the list has one song per row. Both are virtualized. The choice is saved on this device
   (`localStorage`, key `ca-ra.songView`, zod; anything else is the grid), like the karaoke settings (D55). Sam
   picked both (2026-11-16).
4. **Back from the player returns to the same place** in the list: TanStack Router's `scrollRestoration`. It
   works with the virtualizer because the songs come from the query cache, so the list has its full height at
   once. The songs query never leaves the cache (`gcTime: Infinity`): the player doesn't read it, and after the
   default 5 minutes Back would find a short "Loading" page.

## Why

- **Scope: up to 5,000 songs.** The real catalogue is about 30 (Supabase free storage, see `alignment-plan.md`);
  D44 generates up to 5,000 to test at scale.
- **Search runs in the browser (D23, D43)**, so it needs every title. Each key press answers at once with no
  round trip, works on a bad connection, and keeps what is hard to match in SQL: Vietnamese folding (`đ → d`, no
  accents), typo tolerance and ranking. Paging the list would break it: search could only find loaded pages.
- **The data is small:** 7 columns (`id`, `youtube_video_id`, `title`, `artist`, `language`, `duration_seconds`,
  `published_at`), about 150 bytes of JSON per song, so about 150 KB per 1,000 songs before gzip. Downloaded once,
  cached, shared by three components. The heavy columns stay out: plain lyrics (~1.8 KB per song, a separate lazy
  request for lyrics search, D43), audio and lyrics paths (signed URLs, one song at a time, D10).
- **At our size the cost is the DOM, not the data:** 1,000 cards are 1,000 links and images. Measured (D44): each
  key press re-rendered the list for 40–100 ms at 6× CPU slowdown until `SongList` got `memo` (16 ms). Rendering
  every card also makes the first render and scrolling slower as the list grows. Virtualizing fixes the cost that
  grows; paging would fix a cost we don't have.
- **This is a frontend demo:** the effort goes where the problem is (the DOM), measured before and after with
  `/?songs=5000`.
- **The admin list is the same size:** one admin, filters and their counts computed in the browser at once
  (D49). Paging would move the filter and counts into SQL for no gain at 5,000 songs.
- **TanStack Virtual:** the same family as the Router and the Query we use; it handles window scrolling, row
  measuring and overscan. Writing the windowing ourselves is ~80 lines of scroll maths that is easy to get wrong.

## Rejected

- **Server paging for the home list:** it needs server search first (Postgres full-text with `unaccent` and
  `pg_trgm`, a debounced call per key, a cursor API, the fake and contract tests): about two days, and worse search
  results at our size.
- **Paging only the list but searching all songs:** two downloads of the same titles.
- **Rendering in chunks** ("show 60 more" as you scroll): the DOM still grows to every song you scrolled past.
- **CSS `content-visibility: auto`:** no JavaScript, but the elements still exist; a smaller win, kept as a
  fallback if virtualizing ever causes trouble.

## Consequences

- **When to revisit:** past about 10,000 songs, or when the `listSongs` answer passes about 500 KB. Then: search in
  Postgres, keyset (cursor) pagination ("the next 50 after this one": fast on big tables, no shifting pages),
  `useInfiniteQuery`, an `IntersectionObserver` at the end of the list, and a "Load more" button for keyboard and
  screen-reader users (pure infinite scroll never lets them reach the footer).
- **Virtualizing costs to handle:** Ctrl+F only finds rendered songs (the search box covers it); screen readers
  need the position (`aria-setsize`, `aria-posinset`); the scroll position must come back after the player.
- **Measured** with `/?songs=5000`, production build, 6× CPU slowdown, 1280 × 800, grid view (2026-11-16):

  | 5,009 songs                      | before                 | after                   |
  | -------------------------------- | ---------------------- | ----------------------- |
  | Elements in the page             | 55,184                 | 358                     |
  | Song links in the DOM            | 5,009                  | 24                      |
  | First render (load → first song) | 11.6 s                 | 3.1 s                   |
  | Key press in the search box      | 250–650 ms             | 24–56 ms                |
  | Scrolling 100 px a frame for 3 s | 8 frames (up to 1.1 s) | 101 frames (33 ms each) |

  At 1,009 songs: 11,184 → 358 elements, key press 72–136 → 24–64 ms. The 2.4 s long task left at 5,000 was the fake
  making its songs: the lyrics generator joined all its lines on every pass. Fixed (the same songs, a running
  length): longest task 2.4 → 1.25 s, first render 3.1 → 2.0 s. What is left (about 1 s at 6×) is making 9 MB of
  made-up lyrics. Production never pays it: the production build never downloads the fake (checked on the live
  site with `?songs=5000`), and the real `listSongs` doesn't download lyrics. The search index takes
  about 80 ms, zod about 100 ms.

- **The admin list, measured the same way** (2026-11-16): at 1,009 songs 9,208 elements, first render 1.8 s,
  scrolling fine; at 5,009 songs 45,208 elements, first render 8.9 s, 13 frames in 3 s of scrolling.
  **Later improvement** (Sam, 2026-11-16): virtualize it like the home list, one song per row. Not now: the real
  catalogue is about 30 songs, only the admin sees it, and the home list already shows the technique.

- **Each row is placed by hand** (`position: absolute`), and the first card of a row gives the row's height. A new
  view or width gives the rows new keys, so no row keeps a height measured for the old layout.
- **Tests:** jsdom has no layout, so the list's component tests give rows a fixed height; real layout is tested
  in E2E (`song-list.spec.ts`): the DOM stays small at 5,000, the last song is reachable, Tab moves from song to
  song past the first screen, and Back returns to the same song.
- **Tab** reaches the next song because 3 rows are rendered beyond the screen (`overscan`), and new rows come
  with the next scroll event, a frame later.
