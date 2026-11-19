# D77: The admin song page: actions in the header, the review player plays only on a click

- **Status:** decided (Sam, 2026-11-19)
- **Tags:** admin, frontend, player, styling
- **Code:** `apps/web/src/admin/admin-song-page.tsx`, `apps/web/src/admin/publish-button.tsx`,
  `apps/web/src/admin/review-player.tsx`, `apps/web/src/player/player.tsx` (`review`)
- **Related:** D49 (Retry, Stop), D51 (re-tap), D57, D58, D66

## Decision

1. **Header:** thumbnail, title, artist, the stage and job status, and the actions (Publish or Unpublish, Retry,
   Stop) at the right. On a phone the actions go under the title.
2. **Order, top to bottom:** Song info and Lyrics side by side (one column on a phone); Jobs; the review player;
   Word timings. Each full width.
3. **Review player:** doesn't start by itself (changes D58). It keeps the lyrics, and shows only the
   Instrumental / Original switch and the play button with the timeline: no Key, lyrics settings, shortcuts or
   full screen. Its canvas is 18rem high, so the timings below stay in view.

## Why

Sam: the status and the actions belong with the song; the edits come first. The admin opens the page to check or
fix, not to sing, so the song shouldn't start, and the singing controls are noise. The lyrics stay: they show
whether the words light up on time, which is why the admin listens before Publish.

## Rejected

- **The old two columns** (player, publish, jobs left; info, lyrics, timings right): the actions were far from the
  song, and the player started on its own.
- **No lyrics in the review player** (audio controls only): the word timings can't be checked by ear alone.

## Consequences

- The Jobs section lists the jobs only; Retry and Stop moved to the header.
- `PublishSection` is now `PublishButton` (a button and its error, no card).
