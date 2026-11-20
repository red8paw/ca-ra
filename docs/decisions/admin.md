# Admin pages

The admin turns requests into published songs ([`song-pipeline.md`](song-pipeline.md)).

## D47 · Admin pages: guarded in the UI and by RLS; the fake signs in as admin

- Code: `apps/web/src/admin/admin-gate.tsx`, `apps/web/src/routes/admin.tsx`, `apps/web/src/api/api.ts`,
  `supabase/migrations/20261113120000_initial_schema.sql` (`private.is_admin`, `private.require_admin`).
- Pages under `/admin`: `/admin/requests`, `/admin/songs`, `/admin/songs/$songId`, `/admin/add`. `/admin` redirects
  to `/admin/requests`. The only link is "Admin dashboard" in the Account menu, for admins (D67).
- **Two guards.** `AdminGate` shows the pages only to an admin: it is for people and protects nothing. **RLS and
  `private.require_admin()` are the real guard:** anyone can change the JavaScript, nobody can change the database's
  rules (contract tests, D46).
- **The fake signs in as `VITE_FAKE_ROLE`:** `admin` (default) or `user`; a typo stops the app at startup. An admin
  sees every page, so one dev session shows both. User pages show published songs only, for admins too.
  `VITE_FAKE_ROLE=user pnpm dev` shows what a user sees. The fake E2E build sets `user`; the admin flow runs on the
  real project.
- **Rejected:** a UI guard only; the role from `import.meta.env.DEV`; a true/false `isAdmin` (the domain's `roles`
  already lists the values).

## D49 · Song list: filters in the URL; Retry and Stop

- Code: `apps/web/src/admin/songs/` (`song-filters.ts`, `job-buttons.tsx`, `admin-song-list.tsx`),
  `supabase/migrations/20261114180000_stop_job.sql`. Claude's recommendation, accepted.
- **Filters:** All, Failed (the current job failed), In progress (queued or running), Review, Published, each with
  its count. In the URL (`/admin/songs?filter=failed`), checked with zod: an unknown value shows every song. Filtered
  in the browser: the list is loaded already (D60).
- **Retry and Stop** are one component each (`job-buttons.tsx`), on the list rows and in the song page's header (D77).
- **Stop** (`stop_job(song_id)`) fails the queued or running job with "Stopped by an admin", so Retry works at once.
  No active job → `conflict`. No confirmation: the job can be retried with one click.
- A worker still running a stopped job finishes, then `complete_job` is refused (`PT409`); its upload has already
  replaced the files (as in D48).
- **Rejected:** filtering in SQL; a confirmation before Stop.

## D51 · Fix word timings by re-tapping one line

- Code: `packages/lyrics-core/src/retime.ts`, `apps/web/src/admin/song-page/timing-editor.tsx`,
  `supabase/migrations/20261114190000_save_synced_lyrics.sql`, `Api.saveSyncedLyrics`. Claude's recommendation,
  accepted (Sam likes tapping Space).
- **One line, not the song.** The line plays from 2 s before it at 0.75× (the pitch stays); the admin presses Space
  (or Tap) as each word starts.
- **Taps to timings** (`retimeLine`, pure): a word starts at its tap and ends at the next tap; the last word keeps its
  length but ends before the next line. Taps that would break the player (wrong count, backwards, out of order) are
  refused. Each tap is moved 0.1 s earlier (reaction time, in song time).
- **Saving:** a new file `songs/<song id>/karaoke-<time>.json`, then `save_synced_lyrics` points the song to it (it
  checks the file exists). Only for songs in review. Admins may only _add_ `karaoke-*.json` in a song's folder: no
  overwrite, no delete, no audio. The file keeps every field of the old one (unknown top-level fields are kept).
- **Why:** stable-ts gets most lines right; a whole song is ~300 taps, and human taps are 100–250 ms late. A new file
  keeps old timings and cacheable URLs.
- Old timing files stay in the bucket (30–100 KB). The fake serves saved timings as `data:` URLs (dev and tests only).
- **Rejected:** tapping the whole song; dragging word edges on a waveform (a big UI); overwriting `karaoke.json` (an
  update right could replace the audio too); validating the JSON in SQL.

## D59 · Video titles and a song guess from YouTube oEmbed, in the admin's browser

- Code: `apps/web/src/admin/` (`song-info/youtube-video.ts`, `song-info/guess-song-info.ts`,
  `requests/request-list.tsx`), `apps/web/public/_headers`.
- The request list asks `https://www.youtube.com/oembed` for each video (no key, CORS allowed). A row shows the title
  and channel. One call per video per visit (`staleTime: Infinity`, no retry). CSP `connect-src` allows
  `https://www.youtube.com`. The answer is parsed with zod and shown as text only.
- Approve opens the form filled by `guessSongInfo`: noise like "(Official Music Video)" removed; the title cut at
  "-", "|", " / "; the artist is the part that matches the channel, else one with several performers ("x", "&"), else
  the first ("Artist - Title") or the second ("TITLE | ARTIST"); "ft. X" moves to the artist; ALL CAPS → Title Case;
  language `vi` when a Vietnamese-only letter or two accented vowels appear. Nothing is stored without the admin.
- A 4xx (not 429) → "Not available on YouTube". Any other failure: the id, and an empty form.
- **Measured** on 200 real videos (`guess-song-info.samples.ts`): fully right for 92/100 English and 68/100
  Vietnamese. The test fails below that; raise the floors when the guess improves.
- **Why:** the worker runs only after approval, too late for the form. A title sent by the user's browser couldn't be
  trusted.
- **Rejected:** YouTube Data API v3 (a key in the browser); a smarter guess (an LLM): the admin checks anyway.

## D64 · The admin adds a song from a YouTube link

- Code: `apps/web/src/admin/add-song/add-song.tsx`, `apps/web/src/routes/admin/add.tsx`.
- An **Add song** tab: paste a link (the same parser as a user's request), the form fills from oEmbed (D59), the
  admin clicks Approve, and the song page opens at the audio step.
- No database change: the browser calls `requestSong` (a conflict is fine), then `approveRequest`. "Admin X wants
  video Y" is a true request row (D35).
- Two calls, not one transaction: if approval fails, the video waits in Requests. A video with a song already →
  "This video already has a song".
- **Rejected:** dropping the "a request must exist" check in `approve_request` (a migration); do it if the two calls
  ever cause trouble.

## D77 · The song page: actions in the header; the review player plays only on a click

- Code: `apps/web/src/admin/song-page/` (`admin-song-page.tsx`, `publish-button.tsx`, `review-player.tsx`),
  `apps/web/src/player/player.tsx` (`review`).
- **Header:** thumbnail, title, artist, stage and job status, and the actions (Publish or Unpublish, Retry, Stop) on
  the right; under the title on a phone.
- **Order:** Song info and Lyrics side by side (one column on a phone); Jobs (the list only); the review player; Word
  timings. Each full width.
- **Review player:** doesn't start by itself (unlike D58). Lyrics, the Instrumental / Original switch, and play with
  the timeline only: no Key, settings, shortcuts or full screen. Canvas 18rem high, so the timings below stay in view.
- **Why:** the admin opens the page to check or fix, not to sing. The lyrics stay: they show whether words light up on
  time.
- **Rejected:** the old two columns; a review player without lyrics.
