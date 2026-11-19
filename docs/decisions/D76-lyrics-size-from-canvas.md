# D76: The lyrics size comes from the canvas's width and height

- **Status:** decided (Sam, 2026-11-19)
- **Tags:** player, lyrics, frontend
- **Code:** `packages/lyrics-core/src/renderer.ts` (`resize`)
- **Related:** D52, D55 (S / M / L multiply it), D75 (full screen)

## Decision

Font size = the smaller of **width ÷ 20** (about 38 letters in a row) and **height ÷ 10** (about 5 lines on the
screen), at least 20 px, then × S 0.8 / M 1 / L 1.25. No fixed maximum.

| Canvas (measured)              | M     |
| ------------------------------ | ----- |
| Song page, laptop (776×480)    | 39 px |
| Full screen, laptop (1152×568) | 57 px |
| Full screen, TV (1152×848)     | 58 px |
| Phone (358×506)                | 20 px |

## Why

Full screen has more space, so the text should grow by itself, with no special case for full screen. The width
limit keeps long Vietnamese lines from breaking into many rows; the height limit keeps the next line on a short
screen.

## Rejected

- **Width ÷ 16** (about 30 letters): on a TV most Vietnamese lines broke into 2 rows, so only ~3 lines showed.

- **Width only, at most 44 px** (before): full screen on a TV stayed at 44 px.
- **A separate size for full screen:** one more case; the canvas size already says how much space there is.
