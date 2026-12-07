# alignment-bench

Find the best way to time lyrics word by word (D84), measured the same way on every song, before the
main pipeline (`services/song-library`, D83) gets an alignment step.

- **Input:** a song's `vocals.m4a` and `original.m4a`, and its `lyrics.txt`, from `song-library/library/`.
- **Output:** a time for each lyrics word, for `karaoke.json`.
- **Goal:** right on every song whose lyrics are right, with no person needed (thousands of songs).

## Set up (once)

In the Miniforge Prompt (or Anaconda Prompt), from the repo root:

```sh
pnpm --filter @ca-ra/alignment-bench envs     # the ca-ra-alignment env: torch with CUDA, a few GB
```

The first run downloads each model into the Hugging Face and Whisper caches (1.2 GB and 3 GB).

## Solutions

Each is `solutions/<name>.py`. The CTC ones use `nguyenvulebinh/lyric-alignment`, a wav2vec2 model trained on about
1,500 hours of Vietnamese songs (licence CC BY-NC 4.0: no commercial use). It places every lyrics letter in one path
over the whole song (CTC forced alignment), so a line can't be skipped and the last chorus can't be dropped.

| Solution       | How                                                                                      |
| -------------- | ---------------------------------------------------------------------------------------- |
| `stable_ts`    | Whisper large-v3 through stable-ts, the song-worker's settings (the baseline)            |
| `ctc`          | CTC on the vocals stem                                                                   |
| `ctc_original` | CTC on the original mix                                                                  |
| `ctc_both`     | CTC on the average of both: the vocals stem lacks lines a second voice sings (02, 46)    |
| `ctc_finished` | `ctc_both`, then `finish.py`: untimed words filled, held words lit until the voice stops |

## Run

```sh
pnpm --filter @ca-ra/alignment-bench lyrics              # check the lyrics first (see below)
pnpm --filter @ca-ra/alignment-bench run ctc_both        # one solution on every song
pnpm --filter @ca-ra/alignment-bench score               # the results table
```

`python bench.py songs <solution>` lists the songs worst first; `python bench.py lines <solution> <song>`
shows each line's reference time against the solution's. Run one model at a time: two don't fit in 16 GB of
RAM.

Results go to `results/<solution>/<song>.json` (not in git). A song is run again when its lyrics change.

## Check the lyrics first

Wrong lyrics make any aligner look bad. `lyrics` checks them against the singing with no person: the
Vietnamese song model writes down what it hears and also places the lyrics, then each line is compared,
letter by letter, with what was heard during its time (`check.py`). By time, not text order, so three copies
of a chorus can't be matched to the wrong copy.

- A line under 50 % is not sung where the lyrics put it, or not sung at all.
- "Heard, in no lyrics line": a sung part the lyrics lack.
- Not errors: English words (the model writes "I love you" as "ai lớp diu"), interjections, and backing vocals
  in `( )`. The vocals stem has the lead singer only.

Check of 48 songs (2026-12-07): 44 had the right lyrics. Fixed by hand in `song-library/library/<song>/lyrics.txt`
(the tag keeps the original):

| Song                         | Problem                                 | Fix                             |
| ---------------------------- | --------------------------------------- | ------------------------------- |
| 01 Viết Tình Ca              | lines sorted A to Z, repeats gone       | sung order, from the transcript |
| 40 Hái Hoa Rừng Cho Em       | the same                                | the same                        |
| 09 Vầng Trăng Khóc           | the second round (3:07 to 4:44) missing | added                           |
| 44 Chuyện Tình Không Dĩ Vãng | the last line cut short                 | completed, as in `SYNCEDLYRICS` |

## The evaluation (`score.py`)

The same for every solution, written before any tuning.

**Reference:** the line start times in each `.flac`'s `SYNCEDLYRICS` tag (LRC, made by people): 44 songs,
2,073 lines. 01 and 40 have none (every time is 0). 11 and 19 are left out (`BAD_REFERENCES` in `bench.py`: made for
another recording). LRC times line starts only, so accuracy is about the first word of each line.

- Some references are shifted for the whole song (made for another copy of the track): 32 and 43 are 0.8 s late
  against the voice, 26 is 12 s early. So each song is scored after its own median offset; `offset` (the median
  of those) and `big offsets` (songs over 0.5 s) are reported apart.
- The lyrics and the reference can differ (line breaks, a missing part): their words are matched as two
  sequences, and only reference lines whose first word is in the lyrics count.

| Column              | Meaning                                                                              |
| ------------------- | ------------------------------------------------------------------------------------ |
| hit@0.3, @0.5, @1.0 | reference lines whose first word starts within 0.3 / 0.5 / 1 s                       |
| lost                | lines more than 2 s off, or untimed: the viewer sees the wrong line                  |
| clean songs         | songs with no lost line: the ones no person would need to fix                        |
| last line           | songs whose last reference line isn't lost                                           |
| median, p90         | seconds off, over timed lines                                                        |
| untimed             | words with no time                                                                   |
| pileup              | words in runs of 4+ whose starts are under 80 ms apart (the aligner lost the singer) |
| silent              | words whose time is mostly silence in the vocals                                     |
| auto-OK             | songs with no line to check (`check.lines_to_check`): no person needed               |
| false OK            | auto-OK songs with a lost line: these would reach viewers wrong                      |
| lines to check      | lines a person would check                                                           |
| s/song              | seconds per song (RTX 3060 Ti)                                                       |

`untimed`, `pileup`, `silent` and the lines to check need no reference, so production can use them on any song.
The lines to check come from the aligner's own confidence: a line it is unsure of, or an unsure first or last word
over 2 s away from the rest of its line.

## Results (2026-12-07)

| solution     | hit@0.5 | lost | clean songs | last line | p90 (s) | auto-OK | false OK | lines to check | s/song |
| ------------ | ------- | ---- | ----------- | --------- | ------- | ------- | -------- | -------------- | ------ |
| stable_ts    | 78%     | 7%   | 25%         | 73%       | 0.93    | –       | –        | –              | 11.3   |
| ctc          | 96%     | 2%   | 82%         | 91%       | 0.22    | 65%     | 1        | 3%             | 1.3    |
| ctc_original | 98%     | 1%   | 70%         | 91%       | 0.21    | 52%     | 1        | 2%             | 1.3    |
| ctc_both     | 98%     | 1%   | 84%         | 91%       | 0.20    | 56%     | 0        | 2%             | 2.3    |
| ctc_finished | 98%     | 1%   | 84%         | 91%       | 0.20    | 56%     | 0        | 2%             | 2.6    |

**Use `ctc_finished`.** It loses 12 lines out of 2,073, and the check flags all 12. More than half the songs need no
person, and none of those has a lost line.

- **The lost lines left** are interjections at the start or end of a song ("Haw oh woh", "Uh oah", "Hoh", "Eh, eh",
  "Hah-hah"), mostly backing vocals the vocals stem doesn't have, plus one line placed in a break (30).
- **Tried and dropped:** the geometric mean of the stems (73% clean songs); an any-sound token for interjections (no
  gain, 75% with both stems); the vocals stem per line when the model is sure of it, else both (82%); moving a stray
  word next to its line by rule (it moved right words too).
- **Kept:** a word starts at its vowel when its first consonants are over 0.5 s before it (09: a weak "Đ" in the intro,
  30 s early). It took `ctc_both` from 80% to 84% clean songs.
- **Not measured:** English songs. The model knows the letters a to z, but it learned on Vietnamese singing only.

## Test

```sh
pnpm --filter @ca-ra/alignment-bench py:test
```
