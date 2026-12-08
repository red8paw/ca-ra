# Admin

The admin pages were removed with the move to Sam's own library and NAS (2026-12-08); they come back later, rethought
(Sam). v1's pages are in the tag `v1-youtube-r2`. The database is ready for them (D35). What the code still does:

## D47 · The admin role: RLS is the guard; the fake signs in as admin

- Code: `apps/web/src/api/api.ts`, `supabase/migrations` (`private.is_admin`).
- **RLS is the guard:** an admin reads every song, published or not, and gets its files (a preview); a user only
  published songs (contract tests, D46). Admins are promoted by hand in SQL (D45).
- **The fake signs in as `VITE_FAKE_ROLE`:** `admin` (default) or `user`; a typo stops the app at startup. User pages
  show published songs only, for admins too. The fake E2E build sets `user`.
- **Rejected:** the role from `import.meta.env.DEV`; a true/false `isAdmin` (the domain's `roles` already lists the
  values).

## D51 · Fix word timings by re-tapping one line

- Code: `packages/lyrics-core/src/retime.ts`. Claude's recommendation, accepted (Sam likes tapping Space). Kept for the
  admin pages to come; v1's editor is in the tag.
- **Taps to timings** (`retimeLine`, pure): a word starts at its tap and ends at the next tap; the last word keeps its
  length but ends before the next line. Taps that would break the player (wrong count, backwards, out of order) are
  refused. Each tap is moved 0.1 s earlier (reaction time, in song time).
- **Why:** the aligner gets most lines right; a whole song is ~300 taps, and human taps are 100–250 ms late.
- **Rejected:** tapping the whole song; dragging word edges on a waveform (a big UI).

## D77 · A review player that plays only on a click

- Code: `apps/web/src/player/player.tsx` (`review`). Kept for the admin pages to come.
- **Review player:** doesn't start by itself (unlike D58). Lyrics, the Instrumental / Original switch, and play with
  the timeline only: no Key, settings, shortcuts or full screen.
- **Why:** an admin opens a song to check or fix it, not to sing. The lyrics show whether words light up on time.
