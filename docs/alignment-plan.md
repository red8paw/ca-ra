# Alignment tuning plan (later)

Status: planned by Sam on 2026-11-16, not started. The app (frontend, backend, features) comes first.

## What we know (2026-11-16, 6 published songs, 244 lines)

- No words dropped, every lyrics line has a line, no overlaps, 1–3% of words shorter than 60 ms.
- **One clear bug:** in 11 lines (4.5%), the line's **last word is "parked" just before the next line**
  (0–1.7 s before it, often with zero length), 4–33 s after the word before it. It was sung right after that
  word, usually as a long held note that stable-ts couldn't place. On screen the line hangs with its last
  word grey, then lights up during the next verse. First and middle words were never moved.
- Possible fix without the GPU: in `karaoke.py`, next to `drop_unaligned_ending`, move such a word back
  to the end of the word before it (rule: > 3 s after it and ends < 2 s before the next line).
- The numbers can't show a constant offset (highlight always early or late). Only listening or hand-tapped
  timings can.

## Plan

1. **Sample set: 20 songs**, Vietnamese and English. Choose them to cover the hard cases: slow ballads with
   held notes, fast parts and rap, long intros and instrumental breaks, duets, English words in Vietnamese
   songs, a count-in or spoken part.
2. **Reference timings for some of them.** Re-tap (D51) every line of about 5 songs by ear. Without
   these, the evaluation can only find anomalies, not measure accuracy.
3. **Evaluation script**, the same for every run, written before any tuning:
   - anomalies on all 20: parked last words, words < 60 ms or > 2.5 s, lines > 12 s, gaps > 1.5 s inside a line,
     dropped words, overlaps;
   - accuracy on the reference songs: median and 90th-percentile error of word starts (goal: ±100 ms,
     the performance budget in `product.md`);
   - one row per run in a results table: settings → numbers.
4. **Tuning loop on the GPU PC** until the numbers stop improving. Re-use the vocals already separated
   (alignment ≈ 30 s per song, ≈ 10 min per run of 20); only a demucs change needs the 160 s audio step
   again. Two kinds of change, tried separately: stable-ts settings (VAD, silence suppression, model) and
   post-processing in `karaoke.py`.
5. **Re-align every song** in Supabase with a small script (queue an `alignment` job per song). Then
   check the songs whose numbers changed most, and re-publish.
6. **Smaller files:** all three files as AAC in `.m4a` (plays in every browser), vocals kept.

## Open points (decide when we start)

- **Keep the vocals** (Sam, 2026-11-16): re-alignment runs on them (otherwise it repeats demucs, 160 s a
  song), and the player's "Vocals only" sound (D42) stays.
- **Bitrate: AAC 160 kbps** (Claude's recommendation). The source is YouTube audio, already lossy at about
  128–160 kbps, so today's 320 kbps mp3 adds size, not quality. 160 leaves a little headroom over 128 for a
  second lossy encode and demucs' artefacts. About 16 MB a song (3 files), so about 50 songs fit in
  Supabase's free 1 GB; 128 kbps would fit about 65.
- A new decision file (D57) for the chosen settings, and D41 ("revisit with real data") updated.
