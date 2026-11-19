# D57: Pitch shift with Signalsmith Stretch (WASM in an AudioWorklet)

- **Status:** decided (Sam, 2026-11-16) · Reset is the key button in D71
- **Tags:** audio, player, performance, security
- **Code:** `apps/web/src/player/pitch-shift.ts`, `apps/web/src/player/key-controls.tsx`,
  `apps/web/src/player/signalsmith-stretch.d.ts`, `apps/web/src/player/player.tsx`,
  `apps/web/src/player/lyrics-canvas.tsx`, `apps/web/public/_headers`, `apps/web/e2e/player.spec.ts`
- **Related:** D10, D41, D42, D55

## Decision

1. **Library:** [Signalsmith Stretch](https://github.com/Signalsmith-Audio/signalsmith-stretch) (`signalsmith-stretch`,
   MIT): C++ compiled to WASM, running in an AudioWorklet (the audio thread).
2. **Graph:** the `<audio>` element still streams (D42) → `MediaElementAudioSourceNode` → the Stretch node →
   speakers. One node after the source, so a sound switch (D42) keeps the key.
3. **Built on the first key change**, in the click (browsers start an AudioContext only from a user gesture). A song
   that is never transposed downloads nothing (~44 KB + ~48 KB gzip: the library, then its worklet copy).
   After that, the element plays only through the graph, also back at key 0.
4. **Controls:** − / + one semitone, from −6 to +6, and Reset. The key resets for each song (not saved).
5. **Lyrics in sync:** the shifted sound comes out 120 ms after `audio.currentTime` (measured: the library's
   `latency()` matches). The canvas draws `currentTime − delay` (D41).
6. **CSP:** `script-src 'self' 'wasm-unsafe-eval'`. The worklet loads our own copy of the library file
   (`moduleUrl`), not the library's default `blob:` URL: `blob:` in `script-src` is close to `unsafe-eval`.
   `'wasm-unsafe-eval'` allows compiling WASM only, never JavaScript `eval`.
7. **CORS:** the `<audio>` is `crossOrigin="anonymous"`: without CORS, Web Audio gets silence from another origin's
   file. Supabase Storage sends `Access-Control-Allow-Origin: *`.
8. **Failure:** if the worklet doesn't load in 10 s (with a CSP that blocks the WASM it never answers, and nothing
   is thrown), the controls say "Key change isn't available in this browser." The song keeps playing in its key.

## Why

A key change is what a YouTube karaoke video can't do (Sam, 2026-11-16: the most important feature).
Signalsmith Stretch is the only option that is MIT, high quality and WASM. Checked in headless Chromium: a 440 Hz
tone comes out at 440 / 524 / 331 / 881 Hz for 0 / +3 / −5 / +12 semitones; it runs ~80× faster than real time on
a Mac (stereo), so a budget phone has room.

## Rejected

- **SoundTouchJS AudioWorklet:** MPL / LGPL, plain JavaScript (no WASM), an older and lower-quality method.
- **Rubber Band (WASM):** the best quality, but GPL: the whole app would have to be GPL.
- **`bungee-pitch-shift`:** no source repository, unknown author: a supply-chain risk.
- **The worker renders every key:** 13 files per song; the free Supabase plan has 1 GB.
- **`playbackRate`:** changes the tempo too.
- **Bypass the node at key 0:** the 120 ms jump in the sound would be heard on every change to or from 0.
- **The legacy design** (two decoded buffers, a worklet each): a full download before playback (D42).

## Consequences

- E2E (`player.spec.ts`) plays a 440 Hz tone as the song, presses Key up twice, and measures ~494 Hz at the
  speakers: the real build, the real WASM, under the real CSP.
- iOS: Web Audio is muted by the silent switch unless `navigator.audioSession.type = "playback"` (Safari only);
  set before the AudioContext. iOS also stops the AudioContext after a call or Siri ("interrupted") and doesn't
  restart it, so Play calls `resume()` (E2E suspends the context and checks Play restarts it). Not checked on a
  real iPhone yet, nor the lock screen: the steps are in [`manual-tests.md`](../manual-tests.md).
- The admin review player has no Key controls (D77); the timing editor's slow playback (D51) is not affected.
