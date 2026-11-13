# D30: The fake Api uses CDN URLs for samples

- **Status:** decided · 2026-11-13
- **Tags:** testing, audio
- **Code:** `packages/supabase-api/src/fake`
- **Related:** D10, D28

## Decision

The fake returns fixed CDN URLs for 2 sample songs (audio + synced lyrics): the public Supabase Storage bucket
`samples`, at `samples/<youtubeVideoId>/{original,instrumental,vocals}.mp3` and `karaoke.json`. The bucket holds only
these 8 files: MIME types `audio/mpeg` and `application/json`, 20 MB limit.

## Why

Same shape as the real `Api`, which returns signed URLs. Nothing goes into git.

## Rejected

Committing samples; a script that copies them from v1.

## Consequences

- Checked on 2026-11-13: CORS `*`, Range requests (206), correct Content-Type, same bytes as the local files.
- The `karaoke.json` files were regenerated with the current v1 converter (the old samples kept breaks < 3 s).
- Anyone with the URL can download the 2 songs. Delete the bucket after the interview if that matters.
- Open: a player E2E test in CI would depend on this bucket.
