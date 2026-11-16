# D59: Video titles and a song guess from YouTube oEmbed, in the admin's browser

- **Status:** decided (Sam, 2026-11-16)
- **Tags:** admin, frontend, security, validation
- **Code:** `apps/web/src/admin/youtube-video.ts`, `apps/web/src/admin/guess-song-info.ts`,
  `apps/web/src/admin/request-list.tsx`, `apps/web/public/_headers`
- **Related:** D21, D35

## Decision

1. The request list asks YouTube's oEmbed (`https://www.youtube.com/oembed`) for each requested video, from the
   admin's browser: no API key, and it allows CORS. A row shows the video's title and channel instead of its id.
2. Approve opens the form filled with a guess from that title and channel (`guessSongInfo`): noise such as
   "(Official Music Video)" and other brackets removed; the title cut at "-", "|" and " / "; the artist is the part
   that matches the channel, else one with several performers ("x", "&"), else the first ("Artist - Title") or the
   second ("TITLE | ARTIST"); "ft. X" moves to the artist; ALL CAPS made "Title Case"; the language is `vi` when a
   Vietnamese-only letter or two accented vowels appear. The admin checks it and saves. Nothing from YouTube is
   stored without the admin.
3. A 4xx answer (not 429) means YouTube has no video to show (deleted, private, not embeddable): the row says
   "Not available on YouTube". Any other failure: the row shows the id and the form is empty, as before.

## Why

- Answers D35's open question. The browser is enough: oEmbed allows CORS and needs no key. The worker runs only
  after approval, so it is too late for the form.
- Fetched by the admin, not stored at request time: a title sent by the user's browser couldn't be trusted.

## Rejected

- YouTube Data API v3: 50 videos in one call, but it needs an API key in the browser (restricted by referrer).
  Only worth it with hundreds of open requests.
- A smarter guess (artist databases, an LLM): the admin checks every song anyway.

## Consequences

- CSP `connect-src` allows `https://www.youtube.com`.
- oEmbed's answer is parsed with zod (D21) and shown as text only: the uploader wrote it.
- One call per video per visit (`staleTime: Infinity`, no retry). oEmbed has no published limit; a refused call
  (429) shows the id, so nothing breaks.
- Measured on 200 real music videos (`guess-song-info.samples.ts`, found with yt-dlp searches, labelled by
  Claude on 2026-11-16): fully right (title, artist, language) for 92/100 English and 68/100 Vietnamese. The test
  fails if a change drops below that; raise the floors when the guess gets better. Most Vietnamese misses are
  "Title - Artist" from a label's channel (no sign which part is the artist), a Vietnamese song with an English
  title (language `en`), and TV-show titles ("Rap Việt 2024 [Performance]").
- Component tests stub `fetch`. The admin E2E test (real project) calls the real oEmbed under the CSP: its made-up
  video id shows "Not available on YouTube".
