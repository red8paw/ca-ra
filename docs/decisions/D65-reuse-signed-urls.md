# D65: Reuse signed URLs, so the browser caches the songs

- **Status:** decided (Sam: option A, for the demo · Claude's recommendation: 24 h URLs, reuse while 1 h is left) ·
  2026-11-18
- **Tags:** audio, storage, performance, security
- **Code:** `packages/supabase-api/src/supabase/signed-urls.ts`, `packages/supabase-api/src/supabase/supabase-api.ts`
  (`getPlaybackSources`, `connectSupabase`)
- **Related:** D10 (updates "short-lived"), D29, D42, D63

## Decision

`getPlaybackSources` saves each file's signed URL in localStorage (`ca-ra.signedUrls`), keyed by its Storage path.
The next call returns the saved URL while it has more than 1 h left, and signs only the paths it has no URL for.
Signed URLs now last 24 h (before: 1 h). The RLS row query still runs first, every time.

## Why

- **Supabase bills every download as egress**, also a CDN cache hit ("cached egress"). The free plan has 5 GB a
  month; in November 2026 we used 8.85 GB.
- **A new URL each time defeated the browser cache.** Checked on the hosted project (2026-11-18): two signings of the
  same file give two tokens, so two URLs. The browser caches by the full URL, so every page load downloaded the whole
  file again (`preload="auto"`, ~5 MB at 160 kbps). A song switch (D42) downloads a second file.
- **With one URL, the browser cache works.** Storage sends the file with `Expires` (from the object's
  `max-age=3600`) and an `ETag`. Within the hour the browser uses its copy. After that it
  rechecks and gets a 304 (not modified), which is almost no bytes.
- **24 h:** long enough for a day of testing or a karaoke night to reuse one URL. Still short if a URL leaks.
- **1 h left:** a reused URL still works for a whole song with seeking, as the old 1 h URLs did.

## Rejected

- **Supabase Pro** ($25/month, 250 GB cached egress): no code, but a monthly cost for a demo. The choice if real
  users come.
- **Cloudflare R2** (no egress fees): goes against D06b (Supabase is the whole backend).
- **A lower bitrate:** changes D63 and saves only ~20%.
- **A public bucket:** the same egress, and it breaks D10.

## Consequences

- This saves replays on the same device only. Each new listener, device or browser still downloads each file once.
- A saved URL skips the Storage policy. If a song is unpublished, a device that has its URL can still download the
  file until the URL expires (at most 24 h). The app itself checks RLS first, so it no longer shows the song.
- A worker retry replaces a file at the same path (D48). The browser sees the change after its 1 h copy, through the
  `ETag`. New timings are a new file (D29), so they get a new URL at once.
- Without localStorage (blocked site data, Node tests) every call signs again, as before.
- Unchecked: how well Safari caches partial audio responses. Chrome does.
