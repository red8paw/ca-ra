# Player: audio

How the player plays and changes the sound. The look is in [`player-look.md`](player-look.md).

## D42, D71 · One `<audio>` element; two sounds; switching the source

- Code: `apps/web/src/player/` (`audio/switch-source.ts`, `player.tsx`, `controls/playback-controls.tsx`),
  `PlaybackSources`.
- **Two sounds:** Instrumental (default) and Original. The vocals file still exists (alignment reads it, D83), but
  the app never signs a URL for it (no "Vocals only", Sam: singers don't need it).
- **One `<audio>` element plays one source.** A switch: remember `currentTime`, set the new `src`, `play()` at once
  if it was playing (D58), set `currentTime` back on `loadedmetadata`.
- A new `src` reads `currentTime` 0 until its metadata loads. So the canvas keeps the last good time, and a second
  switch or a seek during the load is ignored (it would restart the song). After a failed load a switch works again,
  from 0. Every seek goes through the guarded `seek`.
- Reuse the same element: iOS Safari allows `play()` without a new tap only on an element the user has started.
- A failed load (broken file, network, expired URL) shows "Could not load the audio" and Try again, which reloads the
  page (Sam): new URLs, but from 0:00.
- **Why:** least code; the audio streams, so it starts fast. A switch pauses ~0.3–1 s on 4G: fine for a demo.
- **Rejected for now:** a vocal level (mix original + instrumental). Options for later, with the pitch shift once
  after the mix: two decoded buffers (sync, but a full download and ~170 MB of memory); one 4-channel streamed file
  (unchecked: Safari's channels); instrumental + vocals with resync. Resuming in place after a failed load.

## D57, D71 · Key change with Signalsmith Stretch (WASM in an AudioWorklet)

- Code: `apps/web/src/player/` (`audio/pitch-shift.ts`, `audio/key-controls.tsx`, `audio/signalsmith-stretch.d.ts`,
  `lyrics/lyrics-canvas.tsx`), `apps/web/public/_headers`, `apps/web/e2e/player.spec.ts`.
- Sam: the most important feature, what a YouTube karaoke video can't do.
- **Library:** `signalsmith-stretch` (MIT): C++ as WASM, in an AudioWorklet.
- **Graph:** `<audio>` → `MediaElementAudioSourceNode` → the Stretch node → speakers. One node after the source, so
  a sound switch keeps the key.
- **Built on the first key change**, in the click (an AudioContext needs a gesture). A song never transposed
  downloads nothing (~92 KB gzip). After that the element always plays through the graph, also at key 0.
- **Controls:** − and + (square, 40 px) around "Key 0" / "Key +2" (−6 … +6). A click on the key resets it to 0; on
  hover and focus the number turns into a reset icon. Each song starts in its own key (not saved).
- **Lyrics in sync:** the shifted sound comes 120 ms after `currentTime` (the library's `latency()`); the canvas draws
  `currentTime − delay`.
- **CSP:** `script-src 'self' 'wasm-unsafe-eval'`. The worklet loads our own copy of the library (`moduleUrl`), not a
  `blob:` URL. **CORS:** the `<audio>` is `crossOrigin="anonymous"` (Web Audio gets silence otherwise).
- **Failure:** no worklet in 10 s → "Key change isn't available in this browser." The song keeps playing.
- **iOS:** `navigator.audioSession.type = "playback"` before the AudioContext (else the silent switch mutes it). Play
  calls `resume()` (iOS stops the context after a call). Steps for a real iPhone: [`manual-tests.md`](../manual-tests.md).
- **Tests:** E2E plays a 440 Hz tone, presses Key up twice, and measures ~494 Hz under the real CSP.
- **Rejected:** SoundTouchJS (LGPL, no WASM, lower quality); Rubber Band (GPL); `bungee-pitch-shift` (unknown author);
  the worker renders every key (13 files per song); `playbackRate` (changes the tempo); bypassing the node at key 0
  (a 120 ms jump on every change).

## D58 · The song starts by itself

- Code: `apps/web/src/player/player.tsx`, `apps/web/e2e/player.spec.ts`.
- When the audio URLs and the lyrics have loaded, the player calls `play()` once (Sam: a click on a song means "sing
  it"). Not the admin review player (D77).
- Browsers allow it only after a tap on the page: Chrome remembers the tap on the song list. iOS Safari will likely
  refuse (the song loads after the tap); then the Play button stays. Unchecked on Safari and Firefox.
- E2E tests that check Space or the canvas pause the song first (`openPaused`).
- **Rejected:** the `autoplay` attribute (it would also start a new `src` after a switch while paused).
