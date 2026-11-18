# D42: The player switches the audio source (demo)

- **Status:** decided · 2026-11-13 · for the demo; a vocal mix level comes later; pitch shift is D57; `play()` at once
  after the new `src` in D58; Vocals only removed in D71
- **Tags:** audio, player, performance
- **Code:** `apps/web/src/player/switch-source.ts`, `apps/web/src/player/player.tsx`, `apps/web/src/player/playback-controls.tsx`
- **Related:** D10, D30, D41, D57, D58

## Decision

One `<audio>` element plays one source at a time: instrumental (default), original, or vocals only. Switching:
remember `currentTime`, set the new `src`, set `currentTime` on `loadedmetadata`, `play()` on `canplay`.

A new `src` resets `currentTime` to 0 until the file's metadata loads. So the canvas keeps the last time read while
the audio has metadata (it freezes during the load), and a second switch during the load is ignored (it would
restart the song). After a failed load (`audio.error`), a switch is allowed again; it starts from 0.

## Why

Least code, and the audio streams, so it starts fast. Vocals only is useful to check the alignment against the
canvas. The short pause on a switch (~0.3–1 s on 4G) is fine for a demo.

## Rejected (for now)

A vocal level (e.g. 30% vocal, 100% instrumental) by mixing original + instrumental: the two tracks must be
sample-locked or the shared music sounds phased. Options for later, with pitch shift applied once, after the mix:

- **Two decoded Web Audio buffers** (the legacy design): perfect sync, but a full download before playback, and
  ~85 MB of memory per decoded track (~170 MB for two).
- **One 4-channel file, streamed** (instrumental L/R + original L/R): sync by construction, fast start, little
  memory. Unchecked: whether Safari gives Web Audio the 4 channels separately.
- **Instrumental + vocals stem, two streams with resync:** tolerates small drift, but 100% is not the real original.

## Consequences

- Reuse the same `<audio>` element: iOS Safari allows `play()` without a new tap only on an element the user has
  already started.
- A failed audio load (a broken file, a network drop, an expired signed URL) shows "Could not load the
  audio" and Try again, which reloads the page (Sam, 2026-11-16): new signed URLs, but the song starts at 0:00 with
  the instrumental. Rejected for now: resume in place, which needs the `<audio>` src out of React's props.
- The sample files are 320 kbps (~8.9 MB): measure the start time against the < 3 s budget.
