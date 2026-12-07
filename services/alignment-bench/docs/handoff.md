# Handoff: where the flow stands, and what to improve

For a new session. Read this, then [solution.md](solution.md) (each step, why, limits), [tried.md](tried.md)
(don't retry these without a new idea) and [evaluation.md](evaluation.md) (how to measure).

## Where it stands (2026-12-07)

- Sam accepted the direction: the alignment is close to perfect when the lyrics are right; most bad results come
  from wrong lyrics, which a person fixes easily. Next: rethink each step, and build a stronger harness around the
  model.
- The bench is not used by the song worker or the pipeline yet. Its decisions live in `docs/` here, never in the
  repo's `docs/decisions` (no D-IDs in bench code).
- `song-library/library/` is git-ignored data. The lyrics of 01, 09, 40, 44 and 65 were fixed there on purpose:
  don't revert them. Don't touch `F:\cara-library`.
- GPU and Claude runs: about 6 songs per language until the flow is decided; larger samples after.
- To watch a result: `python ass.py` writes `.ass` karaoke subtitles next to each stem; open the audio in mpv.

## The flow in one paragraph

From the lyrics text, pick the language. The language's wav2vec2 CTC model writes down what it hears; each lyrics
line is compared with what was heard in its time, and Claude judges the lines the code reports: any error left
stops the song (status `lyrics`, with the line or the time). Otherwise the same model places every letter in one
path over the whole song (both stems, letters less likely in silence), untimed words are filled and held words
stretched, and lines the model is unsure of go to a person (status `check`); none → `ok`.

## Topics to improve

Each with the number it should move. Measure before and after with `python bench.py score` and
`python lyrics_eval.py`.

1. **English wrong words** (lyrics check finds 29%; 57% of right English songs reported). The English model hears
   singing badly. Ideas: a model trained on sung English; a listener only on the reported lines; better input to
   the Claude judge.
2. **The lyrics fix step** (deferred bench). Today a bad song stops with a line or a time. A person needs a fast
   way to fix it: what was heard there, a suggested line, then a rerun. Claude can suggest; a person decides.
3. **English songs that need a person** (17% of lines to check, 20% auto-OK). The English model's confidence
   separates right from wrong lines poorly. Ideas: a second signal per line; calibrate on more English songs.
4. **Lost interjection and backing lines** ("Haw oh woh", "aw ah aw"), the main lost lines left. Ideas: time them
   from the voicing between their neighbours, or show them without word timing.
5. **Stranded first word** (65 line 41: the one Vietnamese false OK). A word placed far before its line looks
   like a held vowel. Idea: realign only that line in a window, and keep the result if the model is surer.
6. **A stronger harness:** fixed cases per step (lyrics errors, lost lines, stranded words) that run in seconds
   from the caches; one report per song (status, errors, lines to check) for a person to scan; and more test songs
   (more English pop with word times, more Vietnamese with checked references) once the flow is set.
7. **Licence:** the Vietnamese model is CC BY-NC 4.0 (no commercial use). Find or train another if needed.
8. **Mixed-language songs:** one model per song today; the bench has no half-English, half-Vietnamese song.
9. **Into the pipeline** (later, Sam decides): `karaoke.json` from the flow's result, run as a song-library step.
