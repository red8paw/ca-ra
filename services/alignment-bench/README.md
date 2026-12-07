# alignment-bench

Find the best way to time lyrics word by word (D84), for Vietnamese and English songs, measured the same way
on every song, before the main pipeline (`services/song-library`, D83) gets an alignment step.

- **Input:** a song's `vocals.m4a`, `original.m4a` and `lyrics.txt`.
- **Output:** a time for each lyrics word (for `karaoke.json`), or a lyrics error that says where.
- **Goal:** right lyrics → right times with no person (thousands of songs); wrong lyrics → a specific error, for
  a lyrics-fix step (a later bench).

## The flow (`flow.py`)

| Step         | What                                                                                                      |
| ------------ | --------------------------------------------------------------------------------------------------------- |
| language     | from the lyrics text: Vietnamese if 20% of the words have Vietnamese marks                                |
| lyrics check | what is heard against the lyrics, then Claude (`lyrics_eval.py`, `ctc3_claude`); errors → status `lyrics` |
| alignment    | CTC forced alignment, the model of the song's language, on both stems, letters less likely in silence     |
| finish       | untimed words share the gaps; held words stay lit until the voice stops (`finish.py`)                     |
| verify       | lines the aligner is unsure of → status `check`; none → status `ok` (`check.lines_to_check`)              |

On the bench (right lyrics): Vietnamese 98% of lines within 0.5 s, 12 lost lines in 2,836, all flagged but one.
English 94% within 0.5 s, words 0.20 s off on average (AAE), 19 lost lines in 868, 17 flagged; the other 2 are in
songs that have flagged lines, so no English song passes wrong.

Bad lyrics (Vietnamese): the lyrics check reports no song with right lyrics, and finds 96% of missing choruses, 87%
of cut endings, 74% of lines with 3 wrong words, and all 8 real cases. English: big mistakes are found (a missing
chorus, a cut ending, swapped blocks), wrong words are not: **open**, see "Finding bad lyrics".

## Sam's questions, answered by the data

- **Poor lyrics: code, another model, or Claude?** All three, in a chain. Code compares each line with what the
  model hears in its time: it finds most mistakes but also reports on 26% of songs with right lyrics. Claude
  (`claude -p`, Sonnet, no tools, ~1k tokens and ~5 s a song, cached) then judges only the line reports: false
  alarms drop to none (the one report left was a real error), and 96% of missing choruses are still found. Another
  model (Whisper) as a second listener didn't help on English. English wrong words are still open.
- **Line first, then words?** No clear gain (`ctc_lines`): 97% within 0.5 s against 98%, English AAE 0.62 s
  against 0.58 s. One path over the whole song already puts the lines right; a second pass per line can only
  move words inside their line.
- **English model or Vietnamese model?** Each wins on its own language, by a lot: on English songs AAE 0.58 s
  (English model) against 1.15 s (Vietnamese model); on Vietnamese songs 84% clean songs against 32%. The
  multilingual MMS model is second on Vietnamese and last on English. So the flow picks the model by language.
- **Can Claude evaluate and verify?** Yes, as a judge of the lines the code flags (above). Not as the aligner:
  it can't hear.
- **Speech to text first, then our own matching?** No: worse on both languages, prompted with the lyrics or not, and
  a minute or more of GPU a song against 2 s (see "Whisper" below). Whisper aligning to the lyrics (`stable_ts`) is far behind CTC too.

## Set up (once)

In the Miniforge Prompt (or Anaconda Prompt), from the repo root:

```sh
pnpm --filter @ca-ra/alignment-bench envs     # the ca-ra-alignment env: torch with CUDA, a few GB
```

The first run downloads each model into the Hugging Face, torchaudio and Whisper caches (1 to 3 GB each).

## Test songs

- **Vietnamese:** the song-library's songs (`song-library/library/<song>/`), 65 with right lyrics. The reference
  is the line starts in each `.flac`'s `SYNCEDLYRICS` tag, read once into `cache/<song>.tags.json`.
- **English:** the 20 English songs of JamendoLyrics MultiLang (Durand et al., ICASSP 2023), with every word's
  start and end timed by people. `python jamendo.py download`, then `python jamendo.py separate` (in the
  `ca-ra-separation` env) → `data/jamendo/<song>/`. Each track has its own Creative Commons licence (most are NC
  or ND): for tests only, not in git.

## Solutions

Each is `solutions/<name>.py`. CTC forced alignment places every lyrics letter in one path over the whole song, so
a line can't be skipped and the last chorus can't be dropped.

| Solution                  | How                                                                                         |
| ------------------------- | ------------------------------------------------------------------------------------------- |
| `stable_ts`               | Whisper large-v3 aligned to the lyrics through stable-ts, the song-worker's settings        |
| `ctc`                     | CTC on the vocals stem, Vietnamese model (`nguyenvulebinh/lyric-alignment`)                 |
| `ctc_original`            | the same on the original mix                                                                |
| `ctc_both`                | the same on the average of both: the vocals stem lacks lines a second voice sings (02, 46)  |
| `ctc_finished`            | `ctc_both`, then `finish.py`                                                                |
| `ctc_lines`               | `ctc_both`, then each line again in its own window, on the vocals (`ctc_lines_en`: English) |
| `ctc_en`, `ctc_en_both`   | the English model (wav2vec2 large, LibriSpeech 960 h) on the vocals, on both                |
| `ctc_mms`, `ctc_mms_both` | the multilingual MMS aligner (1,100+ languages, no accents) on the vocals, on both          |
| `full_flow`               | `flow.py`'s alignment: the model of the lyrics language, both stems, silence, finish        |
| `whisper_asr`             | Whisper large-v3 writes down the vocals; the lyrics take the times of the words they match  |
| `whisper_asr_prompted`    | the same, with the lyrics as Whisper's prompt ("limited to the lyrics' words")              |

The CTC models' output is cached per stem in `cache/emissions/`, and Whisper's transcripts in `cache/whisper/`.
A model loads only when its cache misses.

## Run

```sh
pnpm --filter @ca-ra/alignment-bench lyrics              # check the lyrics first (see below)
pnpm --filter @ca-ra/alignment-bench run ctc_both        # one solution on every song
pnpm --filter @ca-ra/alignment-bench score               # the results table, one per language
```

- `python bench.py run <solution> <song filter>`: a filter is a regular expression on the song id, e.g. `"_-_"`
  for the English songs.
- `python bench.py score <solution> ...`: only these, on the songs all of them ran (a slow solution runs on a few).
- `python bench.py songs <solution>` lists the songs worst first; `python bench.py lines <solution> <song>` shows
  each line's reference time against the solution's.
- `python bench.py emissions <model> [song filter]` fills the CTC cache (`vi`, `en`, `mms`).
- Run one model at a time: two don't fit in 16 GB of RAM. GPU and Claude runs: a few songs first.

Results go to `results/<solution>/<song>.json` (not in git). A song is run again when its lyrics change.

## Check the lyrics first

Wrong lyrics make any aligner look bad. Before the bench used a song, its lyrics were checked against the
singing (`check.py`, `lyrics_eval.py`), and the reports read by a person.

| Song                         | Problem                                                    | Now                         |
| ---------------------------- | ---------------------------------------------------------- | --------------------------- |
| 01 Viết Tình Ca              | lines sorted A to Z, repeats gone                          | fixed: sung order           |
| 40 Hái Hoa Rừng Cho Em       | the same                                                   | fixed                       |
| 09 Vầng Trăng Khóc           | the second round (3:07 to 4:44) missing                    | fixed: added                |
| 44 Chuyện Tình Không Dĩ Vãng | the last line cut short                                    | fixed, as in `SYNCEDLYRICS` |
| 65 Ước Gì                    | 3 lines nobody sings                                       | fixed: removed              |
| 54 Tình Thôi Xót Xa          | from 2:10 the singer sings verses the lyrics lack          | `BAD_LYRICS`, left out      |
| 60 Nếu Như Anh Đến           | another song's lyrics                                      | `BAD_LYRICS`, left out      |
| 67 Hoang Mang                | the sung intro (0:10 to 0:44) missing                      | `BAD_LYRICS`, left out      |
| 74 Lâu Đài Tình Ái           | lines sorted A to Z                                        | `BAD_LYRICS`, left out      |
| 11 Hơn Cả Yêu                | the intro is sung about 6 times, the lyrics have it once   | `BAD_LYRICS`, left out      |
| 19 Anh Ơi Ở Lại              | another version's lyrics ("em" and "anh" swapped)          | `BAD_LYRICS`, left out      |
| 38 Qua Cơn Mê                | the last 3 lines are sung twice, the lyrics have them once | `BAD_LYRICS`, left out      |

Fixed in `song-library/library/<song>/lyrics.txt`; the tag keeps the original. The `BAD_LYRICS` songs are the
real cases of the lyrics test below.

## Finding bad lyrics (`lyrics_eval.py`)

`python lyrics_eval.py <checker> [song filter] [every n-th song]` checks every song with right lyrics as it is (a
report is a false alarm), then once per mistake made on purpose (`corrupt.py`): a missing line, a missing chorus,
a cut ending, an extra line from another song, 3 wrong words in a line, two blocks of 4 lines swapped. A mistake
is found when a report names a wrong line, or its time overlaps the singing whose lines are missing (± 2 s).

How a checker works (`ctc3`): the model writes down what it hears (both stems), and the lyrics are placed by the
aligner. Then, by time:

- a line under 50% alike what was heard in its time, or under 85% with one word the aligner found nothing of, is
  reported **wrong**;
- 4+ words heard in no line, which the model is sure of, and 6+ more words heard in a line's time than the line
  has (the next line stretched over a missing chorus), are reported **missing**;
- interjection lines, and English words in a Vietnamese song, are not judged.

`ctc3_claude` sends the **wrong** reports to Claude with what was heard and the lines around; the **missing**
reports had no false alarm and stay as they are.

The one song `ctc3_claude` reported with "right" lyrics (19) has another version's lyrics: so no false alarm. The
same check found 11 and 38. The tables below are from before they joined `BAD_LYRICS`.

| Vietnamese (23 songs) | right lyrics: reported | missing line | missing chorus | cut ending | extra line | wrong words | swapped | real (5) |
| --------------------- | ---------------------- | ------------ | -------------- | ---------- | ---------- | ----------- | ------- | -------- |
| `ctc3` (code)         | 26%                    | 65%          | 96%            | 87%        | 100%       | 78%         | 100%    | 5        |
| `ctc3_claude`         | 4%                     | 65%          | 96%            | 87%        | 91%        | 74%         | 100%    | 5        |

| English                   | right lyrics: reported | missing line | missing chorus | cut ending | extra line | wrong words | swapped |
| ------------------------- | ---------------------- | ------------ | -------------- | ---------- | ---------- | ----------- | ------- |
| `ctc3` (7 songs)          | 86%                    | 86%          | 100%           | 86%        | 100%       | 71%         | 100%    |
| `ctc3_claude` (7)         | 57%                    | 43%          | 100%           | 71%        | 43%        | 29%         | 86%     |
| `ctc3_whisper` (3)        | 100%                   | 67%          | 100%           | 100%       | 100%       | 33%         | 100%    |
| `ctc3_whisper_claude` (3) | 33%                    | 33%          | 100%           | 100%       | 67%        | 0%          | 67%     |

For English, the English model hears singing badly ("carried away by all that you say" → "carry away by i esay"),
so neither code nor Claude can tell a mishearing from a wrong line. Whisper as a third listener (`ctc3_whisper`)
hears some songs much better, but writes nothing for whole verses of others (HILA's first verse): no clear gain,
for a minute of GPU a song. Small samples, to save GPU and Claude time: run larger ones once the flow is decided.

**The last step doesn't catch wrong words either** (`verify`: the flow's lines to check as reports, 22 + 7 songs).
It flags extra lines (95% Vietnamese, 100% English) and swapped blocks, but only 9% (Vietnamese) and 14% (English)
of lines with 3 wrong words: the aligner places wrong words as surely as right ones. So the lyrics check alone must
find them.

## The evaluation (`score.py`)

The same for every solution, written before any tuning.

**Vietnamese reference:** the line starts in each `.flac`'s `SYNCEDLYRICS` tag (LRC, made by people). 01 and 40
have none; 11 and 19 are left out (`BAD_REFERENCES` in `bench.py`: made for another recording). LRC times line
starts only, so accuracy is about the first word of each line.

- Some references are shifted for the whole song (made for another copy of the track): 32 and 43 are 0.8 s late
  against the voice, 26 is 12 s early. So each song is scored after its own median offset; `offset` (the median
  of those) and `big offsets` (songs over 0.5 s) are reported apart.
- The lyrics and the reference can differ (line breaks, a missing part): their words are matched as two
  sequences, and only reference lines whose first word is in the lyrics count.

**English reference:** JamendoLyrics' word times. Line starts come from them, and every word is scored too, with
no offset removed (the standard measures of the lyrics-alignment papers): `AAE`, the mean seconds off of the word
starts; `PCO`, the words within 0.3 s; `word p90`. A word with no time counts as 10 s off.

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
| s/song              | seconds per song (RTX 3060 Ti); CTC rows reuse the cached model output               |

`untimed`, `pileup`, `silent` and the lines to check need no reference, so production can use them on any song.
The lines to check come from the aligner's own confidence: a line it is unsure of, or an unsure first or last word
over 2 s away from the rest of its line.

## Results (2026-12-07)

Vietnamese, 65 songs, 2,836 lines:

| solution       | hit@0.5 | lost | clean songs | last line | p90 (s) | auto-OK | false OK | lines to check | s/song |
| -------------- | ------- | ---- | ----------- | --------- | ------- | ------- | -------- | -------------- | ------ |
| `stable_ts`    | 78%     | 6%   | 24%         | 77%       | 0.92    | –       | –        | –              | 10.9   |
| `ctc`          | 97%     | 1%   | 84%         | 92%       | 0.23    | 71%     | 2        | 3%             | 1.2    |
| `ctc_original` | 97%     | 1%   | 74%         | 92%       | 0.22    | 60%     | 3        | 2%             | 1.2    |
| `ctc_both`     | 98%     | 1%   | 84%         | 92%       | 0.21    | 63%     | 2        | 2%             | 1.9    |
| `ctc_finished` | 98%     | 1%   | 84%         | 92%       | 0.21    | 63%     | 2        | 2%             | 2.3    |
| `ctc_lines`    | 97%     | 1%   | 85%         | 92%       | 0.23    | 69%     | 1        | 3%             | 1.2    |
| `ctc_en_both`  | 91%     | 3%   | 32%         | 82%       | 0.43    | 3%      | 0        | 25%            | 1.0    |
| `ctc_mms_both` | 97%     | 2%   | 77%         | 89%       | 0.24    | 49%     | 0        | 5%             | 0.9    |
| `full_flow`    | 98%     | 0%   | 89%         | 94%       | 0.22    | 63%     | 1        | 3%             | 1.9    |

English, 20 songs, 868 lines, 5,693 words:

| solution       | AAE (s) | PCO | hit@0.5 | lost | clean songs | last line | auto-OK | false OK | lines to check | s/song |
| -------------- | ------- | --- | ------- | ---- | ----------- | --------- | ------- | -------- | -------------- | ------ |
| `stable_ts`    | 1.75    | 65% | 67%     | 21%  | 0%          | 45%       | –       | –        | –              | 9.2    |
| `ctc_both`     | 1.15    | 88% | 82%     | 13%  | 10%         | 65%       | 0%      | 0        | 53%            | 0.7    |
| `ctc_en`       | 0.40    | 90% | 91%     | 4%   | 55%         | 80%       | 35%     | 0        | 12%            | 0.4    |
| `ctc_en_both`  | 0.58    | 92% | 93%     | 3%   | 60%         | 85%       | 25%     | 0        | 15%            | 0.6    |
| `ctc_lines_en` | 0.62    | 88% | 91%     | 3%   | 60%         | 85%       | 40%     | 1        | 11%            | 0.9    |
| `ctc_mms_both` | 2.00    | 83% | 81%     | 13%  | 15%         | 70%       | 0%      | 0        | 37%            | 0.6    |
| `full_flow`    | 0.20    | 92% | 94%     | 2%   | 60%         | 95%       | 20%     | 0        | 17%            | 1.5    |

- **Silence (kept):** where the vocals stem is silent, every letter is made less likely (log −3), so a word goes
  into a break only if nothing fits better. Vietnamese clean songs 84% → 89%; English AAE 0.58 → 0.20 s, mostly
  from one song (Pure Mids: 14.2 → 1.2 s; after its "aw ah aw" lines the path had drifted up to 57 s late). −2
  and −5 tried: −3 is best on both.
- **The lost lines left:** interjections at the start or end of a song ("Haw oh woh", "Uh oah", "aw ah aw"), mostly
  backing vocals; and a line's first word placed on an earlier sound, far from the rest of its line. That one is
  flagged (an unsure word cut off from its line); moving it by rule moved right words too (in real singing a word
  can be held, or a pause can come mid-line).
- **English needs more checks:** 17% of lines flagged, 20% of songs with none. The English model is less sure of
  sung words, so its confidence separates right from wrong lines less well. What it hears in the line's time
  didn't help either.
- **Tried and dropped earlier:** the geometric mean of the stems; an any-sound token for interjections; the vocals
  stem per line when the model is sure of it.
- **Kept earlier:** a word starts at its vowel when its first consonants are over 0.5 s before it (09: a weak "Đ"
  30 s early).
- **Licence:** the Vietnamese model is CC BY-NC 4.0 (no commercial use).

## Whisper: speech to text first

Sam's question 2: write the singing down first, then match it to the lyrics with our own code. `whisper_asr`:
Whisper large-v3 (fp16, temperature 0) transcribes the vocals with word times; the lyrics words take the times of
the words they match, letter by letter (`text.retime`); the rest share the gaps. `whisper_asr_prompted`: the lyrics
are Whisper's prompt in every 30 s window, to keep it to the lyrics' words.

| songs         | solution               | hit@0.5 | lost | AAE (s) | PCO | s/song |
| ------------- | ---------------------- | ------- | ---- | ------- | --- | ------ |
| 15 Vietnamese | `full_flow`            | 98%     | 1%   |         |     | 2      |
|               | `whisper_asr`          | 42%     | 44%  |         |     | 104    |
| 4 Vietnamese  | `full_flow`            | 100%    | 0%   |         |     | 2      |
|               | `whisper_asr`          | 43%     | 44%  |         |     | 134    |
|               | `whisper_asr_prompted` | 72%     | 1%   |         |     | 247    |
| 6 English     | `full_flow`            | 83%     | 6%   | 0.56    | 80% | 2      |
|               | `whisper_asr`          | 58%     | 10%  | 2.09    | 50% | 58     |
| 1 English     | `full_flow`            | 89%     | 8%   | 0.30    | 89% | 2      |
|               | `whisper_asr`          | 62%     | 11%  | 0.88    | 64% | 52     |
|               | `whisper_asr_prompted` | 43%     | 5%   | 0.93    | 48% | 62     |

Whisper hears Vietnamese singing badly, so few words match; the prompt helps there but not enough. Its word times
are 0.4 to 1.0 s early (the score's `offset`). Dropped: worse on both languages, prompted or not. Samples are small
on purpose (GPU time): the gap is too wide for more songs to change the answer.

## Test

```sh
pnpm --filter @ca-ra/alignment-bench py:test
```
