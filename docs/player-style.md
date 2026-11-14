# Player style reference

Target look for the karaoke player, read from a reference video (https://youtu.be/gp5JrcqhmMw, Apple Music
style lyrics). Numbers are measured at 1280×720 and given as % of the viewport. Timings are estimated from frames
at 15 fps (±70 ms).

## Layout

- **Two columns.** Left: cover, square, ~27% of width, top at ~20% of height, small rounded corners and a soft
  shadow. Under it: title (bold) and artist, centred, small.
- **Lyrics column** starts at ~44% of width, left-aligned, wraps at ~92%.
- **Active line sits high**: its top at ~35–40% of height. Lines above it scroll out; 2–3 lines below are
  visible.
- **Bottom fade**: lines fade out towards the bottom edge (a mask, not smaller text).
- All lines use the same font size and weight (bold sans, ~3% of height). Line gap ≈ one line height.
- At the end: a small credit line ("Written by: …").

## Effects

| Name                       | What it does                                                                                                                                                                                                      |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Ambient cover gradient** | Background = the cover's colours (here green, orange, dark brown) as huge blurred shapes that slowly drift and rotate, like a screen saver. Colours change across the whole screen over ~10–15 s. No sharp edges. |
| **Translucent text**       | Inactive and not-yet-sung text is semi-transparent white, so it takes the background colour (looks green or orange). Sung text is opaque white/cream.                                                             |
| **Countdown dots**         | In a gap before a line: 3 dots in the line's place. Each dot goes from translucent to opaque, one after another, splitting the gap in three. All 3 opaque just before the line starts.                            |
| **Soft word wipe**         | The active line fills word by word, left to right. Inside a word the edge is a soft gradient, not a hard cut. The fill follows the word timestamps (D41).                                                         |
| **Staggered line scroll**  | On line change, the whole list moves up by one line. Lines further down start a little later (cascade). Ease-out with a long tail, ~500–600 ms in total.                                                          |
| **Fade on leave**          | The finished line drops from white to translucent in ~130 ms when the switch starts, then scrolls up and out.                                                                                                     |

## Ambient cover gradient: Apple's recipe

Read from the Apple Music web player's full-screen view (`LyricsScene`, built with PixiJS + pixi-filters).
No colour extraction: it draws the cover image itself.

- One `<canvas>` behind everything, **15 fps** (`ticker.maxFPS = 15`), `powerPreference: "low-power"`.
- **4 copies of the cover**, centred, sizes 125%, 80%, 50% and 25% of the screen width.
- Each copy **rotates** at its own speed (rad per 33 ms frame): +0.003, −0.008, −0.006, +0.004. The two small
  copies also **orbit** the centre on a circle of radius ¼ of the width. With `prefers-reduced-motion`: all
  +0.001.
- Filters on the group, in order: a **twist** (angle −3.25, radius 900 px, centred), **blur** 5 → 10 → 20 → 40 →
  80 px (stacked), then **saturation 2.75, contrast 1.9, brightness 0.7**.
- On top: black at 50% opacity, then white at 5%.
- New song: the new copies fade in over ~1.6 s (alpha −0.02 per frame) while the old ones fade out.

## Checked later (2026-11-15, frames at 10 fps)

- Sung words don't lift: the baseline stays put while the wipe passes.
- The countdown dots don't pulse or change size; each only fades from translucent to opaque.
- Sung text is a warm cream (close to `#fff6d5`), not pure white; ours is the theme's `ink`.

## Not checked yet

- The exact text opacity values and the blend mode.
