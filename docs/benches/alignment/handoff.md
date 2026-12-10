# Handoff: where the flow stands, and what to improve

For a new session. Read this, then [solution.md](solution.md) (each step, why, limits), [tried.md](tried.md)
(don't retry these without a new idea) and [evaluation.md](evaluation.md) (how to measure).

## Where it stands (2026-12-07)

- Sam accepted the direction: the alignment is close to perfect when the lyrics are right; most bad results come
  from wrong lyrics, which a person fixes easily. Next: rethink each step, and build a stronger harness around the
  model.
- song-library's `align` step runs this flow (2026-12-08): a change here changes the pipeline. The bench's notes
  live here, in `docs/benches/alignment/`: bench notes, so no D-IDs in them or in the bench code.
- `song-library/library/` is git-ignored data, one folder per ISRC ([songs.md](songs.md): the numbers used here).
  The lyrics of 01, 09, 40, 44 and 65 were fixed there on purpose: don't revert them. `F:\cara-library` is Sam's
  music library: read it, never write to it.
- GPU and Claude runs: about 6 songs per language until the flow is decided; larger samples after.
- To watch a result: `python ass.py` writes `.ass` karaoke subtitles next to each stem; open the audio in mpv.

## Topics to improve

Each with the number it should move. Measure before and after with `python bench.py score` and
`python lyrics_eval.py`.

1. **English wrong words** (lyrics check finds 29%; 57% of right English songs reported). The English model hears
   singing badly. Ideas: a model trained on sung English; a listener only on the reported lines; better input to
   the Claude judge.
2. **The lyrics fix step.** Done 2026-12-10: `lyrics_loop.py`, Claude edits the lyrics versions (song-library's
   `lyrics` step); Sam checked 19 songs by ear, all right. The deferred ideas below came before it.
3. **English songs that need a person** (17% of lines to check, 20% auto-OK). The English model's confidence
   separates right from wrong lines poorly. Ideas: a second signal per line; calibrate on more English songs.
4. **Lost interjection and backing lines** ("Haw oh woh", "aw ah aw"), the main lost lines left. Ideas: time them
   from the voicing between their neighbours, or show them without word timing.
5. **Stranded first word** (65 line 41: the one Vietnamese false OK). A word placed far before its line looks
   like a held vowel. Idea: realign only that line in a window, and keep the result if the model is surer.
6. **A stronger harness.** Done 2026-12-08: `cases_test.py` (step 2 code rules on the 8 real bad-lyrics cases
   and 7 clean songs; step 5 on the 31 lost lines, 3 known unflagged; about 20 s from the caches) and
   `bench.py report` (each song's status as the whole flow gives it). Left: Claude's part of step 2 as fixed cases
   (34 of 92 songs have no cached answer), and more test songs (more English pop with word times, more Vietnamese
   with checked references) once the flow is set.
7. **Licence:** the Vietnamese model is CC BY-NC 4.0 (no commercial use). Find or train another if needed.
8. **Mixed-language songs:** one model per song today; the bench has no half-English, half-Vietnamese song.
9. **Lead vocals the separation puts in the backing** (Sam, 2026-12-10). The lyrics are right, but the karaoke model
   (gabox v2) leaves a lead line out of `vocals.m4a`, so the line is timed badly (Lạc Trôi, FRX201661143), or the
   lyrics loop hears nothing there and drops it (Chuyện Như Chưa Bắt Đầu, TCABS1324289: the line was really sung).
   Em Của Ngày Hôm Qua (FR6V82609910) too: timed badly, from the audio.
   Ideas, both Sam's:
   - Align on `original.m4a` only, then drop `vocals.m4a` (space; alignment no longer depends on separation).
     Already measured: the mix alone keeps every line in 74% of Vietnamese songs, against 84% on the vocals and
     89% for the current flow (`tried.md`). The vocals stem also drives the silence penalty, `finish` and the loop's
     "heard" text.
   - A non-karaoke model (BS-RoFormer, in separation-bench) for the vocals stem: it keeps the backing voices'
     lines too. Costs: 9 to 15 min more per song (the karaoke model still makes the instrumental), and the loop then
     hears backing vocals, which the lyrics must not keep. Try on the 2 songs above first.

## Deferred: the lyrics fix loop (ideas, 2026-12-08)

**How the 5 library songs were fixed (2026-12-07).** By hand, by Claude in a Claude Code session; no script and
no `claude -p`. For each song the code check flagged, Claude read the lyrics, what the model heard with times,
and the `.flac`'s `SYNCEDLYRICS` tag (timed lyrics made by people), then rewrote `lyrics.txt`: 09 and 44 from the
tag, 01 and 40 in sung order from the heard text (no tag), 65 by removing 3 unsung lines. The check then matched
at 97%. About 6 minutes for four songs.

**The idea.** Do that as a step:

1. Lyrics from more than one source: the `LYRICS` tag, the `SYNCEDLYRICS` tag, lrclib (an outside service: a
   request sends the title and artist).
2. Compare each with what is heard, by time.
3. Fix by code where the rule is plain (a part sung more times than written: 11, 38; lines sorted A to Z: 74),
   by Claude where it isn't (missing verses, another version).
4. A loop: lyrics check → fix → alignment → verify, until the check passes. A person approves each fix.

**The risk.** One model hears, checks and judges, so the loop can write what the model heard, not what was sung.
Fine in Vietnamese; English hears badly ("carried away by all that you say" → "carry away by i esay"). A second
lyrics source matters more than Claude.

**Cost (estimates, not measured).** No extra GPU: the hearing is the cached step 3 output. Per Claude call: about
5,000 to 10,000 tokens in (lyrics, heard text with times, the tag), 1,000 to 2,000 out, 10 to 30 s. Only songs step
2 stops: 12 of 73 library songs had bad lyrics (16%). The share of the weekly plan is unknown: check `/usage` before and
after 6 songs.

**How to know a fix is good.** `corrupt.py` breaks lyrics on purpose and keeps the right line: count how often the
fix gives it back. Then on the 12 real cases (the tags of the 5 fixed songs, the 7 below).

**The 7 bad-lyrics songs not fixed** (`BAD_LYRICS` in `bench.py`). Found late on 2026-12-07 and left out of the
score; no other reason. They can be fixed: 11, 38, 74 by a plain rule; 19 with a second source; 54, 60, 67 need a
second source (the heard text is too noisy to write verses). Keep their wrong text as test cases either way.
4 of them (19, 38, 67, 74) pass step 5 as `ok`: the aligner is sure of wrong words, so step 2 must run first.

**Unblocked (2026-12-08):** the lyrics test reads the tags of 01, 09, 40 and 44 again (`songs.json` points to
`F:\cara-library`). Since then the songs are in a new order (by artist folder), so `every n-th song` picks
other songs than before.
