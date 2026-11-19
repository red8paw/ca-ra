# D58: The song starts by itself; a sound switch plays at once

- **Status:** decided (Sam, 2026-11-16) · admin review player in D77
- **Tags:** audio, player
- **Code:** `apps/web/src/player/player.tsx`, `apps/web/src/player/switch-source.ts`, `apps/web/e2e/player.spec.ts`
- **Related:** D42, D57

## Decision

1. **Autoplay:** when the audio URLs and the lyrics have loaded, the player calls `play()` once. Not the admin
   review player (D77).
2. **Sound switch (changes D42):** `switchSource` calls `play()` right after it sets the new `src`, not on `canplay`.

## Why

1. Sam: a click on a song means "sing it". One tap less.
2. Less code, and a pause during the load (the Pause button, the lock screen, a headset) is no longer undone when
   the new file can play.

## Rejected

- The `autoplay` attribute: the browser would also start a new `src` after a sound switch while paused.

## Consequences

- Browsers allow it only after a tap on the page. Chrome remembers a tap from the song list, so a click on a song
  plays. iOS Safari allows `play()` only inside the tap, and the song loads after it, so it will likely refuse; a
  direct link may be refused too. Then the Play button stays, as before. Unchecked on Safari and Firefox.
  Headless Chromium in the E2E tests always allows it.
- The pitch shift (D57) still starts only from a click on the key buttons: an AudioContext needs a tap.
- E2E tests that check Space or the canvas pause the song first (`openPaused`).
