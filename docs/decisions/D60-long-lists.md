# D60: Long lists: load every song, virtualize the DOM, no paging

- **Status:** decided (Sam, 2026-11-16) · not built yet
- **Tags:** performance, frontend, search, data, admin
- **Code:** `apps/web/src/songs/song-list.tsx`, `apps/web/src/admin/admin-song-list.tsx`,
  `packages/supabase-api/src/supabase/supabase-api.ts` (`listSongs`, `listAdminSongs`)
- **Related:** D23, D29, D43, D44, D49

## Decision

A long list has two separate problems: how much **data** we download, and how much **DOM** we render.

1. **Data: load every song, no paging,** on the home page and in the admin song list. One `listSongs` request
   (TanStack Query key `["songs"]`) serves the home list, the search box and the favourites row.
2. **DOM: virtualize** the home song list with TanStack Virtual (`@tanstack/react-virtual`): only the rows on
   screen are in the DOM, whatever the number of songs. Rows of cards; the number of columns comes from the
   container's width. The admin list gets the same treatment only if a measurement shows it needs it.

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
- **Measure** with `/?songs=5000`, production build, 6× CPU slowdown: DOM size, first render, key press and scroll
  frames, before and after.
