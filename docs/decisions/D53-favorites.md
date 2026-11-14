# D53: Favourites are a table, private to each user

- **Status:** accepted (Claude's recommendation, overnight UI loop; Sam asked to build the logic behind UI that
  exists) · 2026-11-15
- **Tags:** data, supabase, security, frontend
- **Code:** `supabase/migrations/20261115010000_favorites.sql`, `packages/supabase-api/src/api.ts`
  (`listFavoriteSongIds`, `setFavorite`), `packages/supabase-api/src/fake/fake-api.ts`,
  `packages/supabase-api/src/supabase/supabase-api.ts`, `apps/web/src/player/song-actions.tsx`,
  `apps/web/src/songs/favorites-query.ts`, `apps/web/src/songs/favorite-songs.tsx`,
  `apps/web/src/songs/song-list.tsx`
- **Related:** D31, D36, D46 (rule 20), D52

## Decision

1. **A `favorites` table:** `(user_id, song_id)` primary key, `user_id` defaults to `auth.uid()`, both cascade on
   delete. An index on `song_id` for the cascade.
2. **RLS:** a user reads, adds and removes only their own rows, and may only star a song the songs policy lets
   them see. The app checks nothing more: the database is the guard (D06b).
3. **Api:** `listFavoriteSongIds()` and `setFavorite({ songId, favorite })`. Starring twice is an
   `on conflict do nothing`, unstarring twice deletes nothing: the star button can't get out of step with a
   double click.
4. **UI:** the star on the player page reads and writes it, and updates at once (optimistic), then rolls back on
   an error. Saves run one at a time, in click order.
5. **Home page:** a "Your favourites" row above "All songs". It matches the ids against the published songs in
   the browser, not in a query: that list is already loaded for search (D23), and an unpublished starred song
   drops out by itself. A join in a view would fetch the same songs twice.

## Why

The star was already on the player (D52, UI first). A table with RLS is the smallest real version, and it is
private by construction. `localStorage` would lose the stars on another device and show nothing about RLS.

## Rejected

- **`localStorage`:** per device, and nothing to test against the database.
- **A `favorite` column or an array on `profiles`:** a profile update policy for one list, and no cascade when a
  song is deleted.

## Consequences

- **The migration must be applied before a push:** `supabase db push`. Until then CI's contract tests on the
  hosted project fail on rule 20, and the deployed app's star would fail.
