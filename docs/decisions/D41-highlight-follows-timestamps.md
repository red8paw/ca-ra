# D41: The word highlight follows the JSON timestamps exactly

- **Status:** decided · 2026-11-13 · revisit with real data
- **Tags:** lyrics, player
- **Code:** `packages/lyrics-core/src/timeline.ts`
- **Related:** D40

## Decision

A word's highlight wipes from its `start` to its `end`, with no lead. A word with no duration (`start >= end`) wipes
in 0.1 s from its `start`.

## Why

First see the alignment data as it is. Tune the singing experience once the player plays real songs.

Zero-length words happen in the samples (7 in 2 songs). Likely causes: a quiet backing vocal in brackets, the first
word after a break, a word before a held note. Without a rule, the progress divides by zero.

## Rejected (for now)

- A constant lead (~150 ms) so singers see the word a little early. Revisit with real data.
- Guessing when the alignment marked a word too early (~1 s): from the timings alone this looks the same as a real
  held note.

## Consequences

- Open, to discuss: fixing bad timings in the pipeline (flag suspicious words at review, D35; spread time over
  neighbours; mark bracketed lines as `back_vocal`).
- Possible later: a user "lyrics offset" setting (Bluetooth headphones add 150–250 ms of delay).
