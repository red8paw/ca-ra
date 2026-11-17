# D64: The admin adds a song from a YouTube link

- **Status:** accepted (Sam + Claude's recommendation: Sam asked for it, Claude chose how) · 2026-11-17
- **Tags:** admin, frontend, supabase
- **Code:** `apps/web/src/admin/add-song.tsx`, `apps/web/src/routes/admin/add.tsx`
- **Related:** D35, D59

## Decision

1. A third admin tab, **Add song**: the admin pastes a YouTube link (the same parser as a user's request), the
   form is filled from YouTube's oEmbed with `guessSongInfo` (D59), the admin edits it and clicks **Approve**.
   The song page opens, at the audio step.
2. No database change. The browser calls `requestSong` (a conflict, "already requested by me", is fine), then
   `approveRequest`. The admin's paste is a request too: "admin X wants video Y" is a true log row (D35).

## Why

- For the demo, waiting for a user's request is too slow. Sam asked for it.
- Reusing both calls keeps one approval path: no migration, no new contract test, the fake already mirrors it.

## Rejected

- Drop the "a request must exist" check in `approve_request` (a migration): one atomic call, but the hosted project
  needs a migration push and the contract test changes. Worth it if the two calls ever cause trouble.

## Consequences

- Two calls, not one transaction. If the approval fails after the request, the video waits in Requests, where the
  admin can approve it.
- A video that already has a song: the request is logged (hidden from the list) and Approve says "This video
  already has a song".
