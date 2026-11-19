# Manual tests

What the E2E tests can't check: a real phone, and browsers other than Chromium. Run on the live site (https://cara-99y.pages.dev), signed in.

## iPhone (Safari): lock screen and interruptions (D57, D58)

Open a song and play it. Set the key to +2: the sound then goes through the pitch shift (Web Audio), which iOS
treats differently from a plain `<audio>`.

| #   | Do                                                     | Expect                                                                         | Result |
| --- | ------------------------------------------------------ | ------------------------------------------------------------------------------ | ------ |
| 1   | Open a song from the list                              | It may not start by itself (iOS allows `play()` only inside a tap): Play shows |        |
| 2   | Turn the silent switch on                              | The sound keeps playing                                                        |        |
| 3   | Lock the screen                                        | The sound keeps playing; the lock screen shows the title and the cover         |        |
| 4   | Pause, then play, from the lock screen                 | Both work; the key is still +2                                                 |        |
| 5   | Unlock                                                 | The lyrics match the sound; the button shows the right state                   |        |
| 6   | Start Siri while it plays, then close Siri             | The sound stops; Play brings it back, still +2, the lyrics in sync             |        |
| 7   | Get a phone call (or a FaceTime call) while it plays   | Same as 6                                                                      |        |
| 8   | At +2, switch Original → Instrumental                  | Same position, same key                                                        |        |
| 9   | Pause with headphones (button or AirPods tap) during 8 | It stays paused when the new file has loaded                                   |        |

If a step fails: note the iOS version and which step, and whether Play fixes it.

## Not checked yet (only headless Chromium so far)

- Safari 17.5 and Firefox: `light-dark()` colours, the native popovers (Account menu, lyrics settings, shortcuts) and
  their placement, lyrics fonts (`document.fonts.load`), the time slider, a click or tap on a lyric line.
- Safari and Firefox: the song starts by itself after a click on the list (D58); Safari: a replay comes from the
  browser cache, not a new download (D65).
- A real TV and an Android phone: full screen (D75).
- A real phone: 60 fps in the player (measured only in headless Chrome at 6× CPU slowdown).
- Windows high contrast (only Chromium's forced-colors emulation): the header and the lyrics.
- A screen reader: the lyrics settings popover, the loading state of the player.
