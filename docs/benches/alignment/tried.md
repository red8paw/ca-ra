# What was tried, and why it was dropped

Every solution measured on the bench, 2026-12-07, and why it lost to the current one ([solution.md](solution.md)).
The code of these is gone (git history keeps it: commit `bc1186a` and before). Measures: [evaluation.md](evaluation.md).

## Aligners

Vietnamese, 65 songs, 2,836 lines, right lyrics:

| Solution       | How                                                                       | within 0.5 s | lost | songs with no lost line | last line right | p90 (s) | auto-OK | false OK | lines to check | s/song |
| -------------- | ------------------------------------------------------------------------- | ------------ | ---- | ----------------------- | --------------- | ------- | ------- | -------- | -------------- | ------ |
| `stable_ts`    | Whisper large-v3 aligned to the lyrics (stable-ts), the old song worker's | 78%          | 6%   | 24%                     | 77%             | 0.92    | –       | –        | –              | 10.9   |
| `ctc`          | CTC, Vietnamese model, vocals stem                                        | 97%          | 1%   | 84%                     | 92%             | 0.23    | 71%     | 2        | 3%             | 1.2    |
| `ctc_original` | the same on the original mix                                              | 97%          | 1%   | 74%                     | 92%             | 0.22    | 60%     | 3        | 2%             | 1.2    |
| `ctc_both`     | the same on both stems                                                    | 98%          | 1%   | 84%                     | 92%             | 0.21    | 63%     | 2        | 2%             | 1.9    |
| `ctc_finished` | `ctc_both`, then finish                                                   | 98%          | 1%   | 84%                     | 92%             | 0.21    | 63%     | 2        | 2%             | 2.3    |
| `ctc_lines`    | `ctc_both`, then each line again in its own window                        | 97%          | 1%   | 85%                     | 92%             | 0.23    | 69%     | 1        | 3%             | 1.2    |
| `ctc_en_both`  | the English model, both stems                                             | 91%          | 3%   | 32%                     | 82%             | 0.43    | 3%      | 0        | 25%            | 1.0    |
| `ctc_mms_both` | the multilingual MMS aligner, both stems                                  | 97%          | 2%   | 77%                     | 89%             | 0.24    | 49%     | 0        | 5%             | 0.9    |
| **current**    | model by language, both stems, silence penalty, finish                    | 98%          | 0%   | 89%                     | 94%             | 0.22    | 63%     | 1        | 3%             | 1.9    |

English, 20 songs, 868 lines, 5,693 words:

| Solution       | How                                 | AAE (s) | PCO | within 0.5 s | lost | songs with no lost line | last line right | auto-OK | false OK | lines to check | s/song |
| -------------- | ----------------------------------- | ------- | --- | ------------ | ---- | ----------------------- | --------------- | ------- | -------- | -------------- | ------ |
| `stable_ts`    | as above                            | 1.75    | 65% | 67%          | 21%  | 0%                      | 45%             | –       | –        | –              | 9.2    |
| `ctc_both`     | the Vietnamese model, both stems    | 1.15    | 88% | 82%          | 13%  | 10%                     | 65%             | 0%      | 0        | 53%            | 0.7    |
| `ctc_en`       | the English model, vocals stem      | 0.40    | 90% | 91%          | 4%   | 55%                     | 80%             | 35%     | 0        | 12%            | 0.4    |
| `ctc_en_both`  | the English model, both stems       | 0.58    | 92% | 93%          | 3%   | 60%                     | 85%             | 25%     | 0        | 15%            | 0.6    |
| `ctc_lines_en` | `ctc_en_both`, then each line again | 0.62    | 88% | 91%          | 3%   | 60%                     | 85%             | 40%     | 1        | 11%            | 0.9    |
| `ctc_mms_both` | the MMS aligner, both stems         | 2.00    | 83% | 81%          | 13%  | 15%                     | 70%             | 0%      | 0        | 37%            | 0.6    |
| **current**    | as above                            | 0.20    | 92% | 94%          | 2%   | 60%                     | 95%             | 20%     | 0        | 17%            | 1.5    |

| Tried                                                  | Why dropped                                                                                                                                                                                                               |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Whisper aligned to the lyrics (`stable_ts`)            | far behind CTC on both languages (Vietnamese 78% vs 98% within 0.5 s; English 21% lost), and 5 times slower. The old song worker used it.                                                                                 |
| The mix only (`ctc_original`)                          | 74% songs with no lost line, against 84% on the vocals.                                                                                                                                                                   |
| The vocals stem only (`ctc`, `ctc_en`)                 | loses lines a second voice sings (02, 46): both stems lose fewer lines (English 4% → 3%, songs with no lost line 55% → 60%).                                                                                              |
| Geometric mean of the stems                            | 73% songs with no lost line, against 84% for the average.                                                                                                                                                                 |
| The vocals stem per line, when the model is sure of it | 82% songs with no lost line, against 84%.                                                                                                                                                                                 |
| One model for both languages                           | each model wins on its own language by a lot: the English model on Vietnamese 32% songs with no lost line; the Vietnamese model on English AAE 1.15 s.                                                                    |
| MMS, the multilingual aligner (1,100+ languages)       | second on Vietnamese (77%), last on English (AAE 2.00 s); it has no Vietnamese accents.                                                                                                                                   |
| Lines first, then words (`ctc_lines`)                  | no clear gain: 97% vs 98% within 0.5 s, English AAE 0.62 vs 0.58 s. One path over the song already puts the lines right; a second pass can only move words inside their line. The same on both stems for the second pass. |
| Silence penalty 2 or 5                                 | 3 is best on both languages.                                                                                                                                                                                              |
| An "any sound" token for interjections                 | no gain on the interjection lines it was for.                                                                                                                                                                             |
| Moving a stranded first word to its line, by rule      | moved right words too: in real singing a word can be held, or a pause can come mid-line. Now flagged by verify instead.                                                                                                   |
| Moving the words before a gap of 2+ s in a line        | 6 of the 10 Vietnamese lines with such a gap had right starts.                                                                                                                                                            |

## Speech to text first (Whisper ASR)

Sam's question: write the singing down first, then match it to the lyrics with our own code. Whisper large-v3
(fp16, temperature 0) wrote the vocals down with word times; the lyrics words took the times of the words they
matched, letter by letter; the rest shared the gaps. `prompted`: the lyrics as Whisper's prompt in each 30 s window.

| Songs         | Solution          | within 0.5 s | lost | AAE (s) | PCO | s/song |
| ------------- | ----------------- | ------------ | ---- | ------- | --- | ------ |
| 15 Vietnamese | current           | 98%          | 1%   |         |     | 2      |
|               | Whisper           | 42%          | 44%  |         |     | 104    |
| 4 Vietnamese  | current           | 100%         | 0%   |         |     | 2      |
|               | Whisper           | 43%          | 44%  |         |     | 134    |
|               | Whisper, prompted | 72%          | 1%   |         |     | 247    |
| 6 English     | current           | 83%          | 6%   | 0.56    | 80% | 2      |
|               | Whisper           | 58%          | 10%  | 2.09    | 50% | 58     |
| 1 English     | current           | 89%          | 8%   | 0.30    | 89% | 2      |
|               | Whisper           | 62%          | 11%  | 0.88    | 64% | 52     |
|               | Whisper, prompted | 43%          | 5%   | 0.93    | 48% | 62     |

Dropped: worse on both languages, prompted or not, and 25 to 120 times slower. Whisper hears Vietnamese singing
badly, so few words match; its word times are 0.4 to 1.0 s early. The samples are small on purpose (GPU time): the
gap is too wide for more songs to change the answer.

## Verify

| Tried                                                     | Why dropped                                                                         |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| What the model hears in a line's time, as a verify signal | a small gain on Vietnamese, none on English.                                        |
| A separate confidence bar for English                     | the English model's confidence separates right from wrong lines poorly, at any bar. |

## Lyrics check

Same test as the current check (mistakes made on purpose, plus real cases; [evaluation.md](evaluation.md)).

| Tried                                                                                              | Why dropped                                                                                                                                                                                                                |
| -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Comparing in text order, then the first rules by time (`ctc`, `ctc2`, `ctc2` at 60% and 70% alike) | found few wrong-word lines (9%). The current rules (by time, the weakest word, the sure run) raised it to 87% on the sample of the time.                                                                                   |
| The code alone, no Claude (`ctc3`)                                                                 | reports 26% of Vietnamese songs with right lyrics (40% on all 68), and 86% of English ones.                                                                                                                                |
| Claude also judging the missing-words reports                                                      | dropped real missing choruses: the next line is stretched over the chorus, so what was heard in its time contains the line. Those reports skip Claude now, with a code rule (6+ more words heard).                         |
| Whisper as a third listener (`ctc3_whisper`, 3 English songs)                                      | no clear gain (wrong words 33%, right lyrics reported 100%; with Claude 0% and 33%), for a minute of GPU a song. It wrote nothing for whole verses (HILA's first).                                                         |
| Whisper alone as the listener (6 English songs)                                                    | found 50% of wrong-word lines, against 83% for the CTC model.                                                                                                                                                              |
| Verify as the lyrics check (its lines to check as reports; 22 Vietnamese + 7 English songs)        | found 9% (Vietnamese) and 14% (English) of lines with 3 wrong words, 9% of missing choruses, 0% of missing lines; reported 32% and 86% of songs with right lyrics. The aligner places wrong words as surely as right ones. |

Results of `ctc3` (code) against the current check (code, then Claude):

| Songs reported / mistakes found | right lyrics | missing line | missing chorus | cut ending | extra line | wrong words | swapped blocks |
| ------------------------------- | ------------ | ------------ | -------------- | ---------- | ---------- | ----------- | -------------- |
| Vietnamese, code (23 songs)     | 26%          | 65%          | 96%            | 87%        | 100%       | 78%         | 100%           |
| Vietnamese, current             | 4%           | 65%          | 96%            | 87%        | 91%        | 74%         | 100%           |
| English, code (7 songs)         | 86%          | 86%          | 100%           | 86%        | 100%       | 71%         | 100%           |
| English, current                | 57%          | 43%          | 100%           | 71%        | 43%        | 29%         | 86%            |
| English, Whisper (3 songs)      | 100%         | 67%          | 100%           | 100%       | 100%       | 33%         | 100%           |
| English, Whisper + Claude (3)   | 33%          | 33%          | 100%           | 100%       | 67%        | 0%          | 67%            |

## Vocals stems for alignment only (2026-12-11)

For songs that already have an instrumental (karaoke videos: a Music and a Karaoke track), the vocals stem only
feeds the aligner. `stems.py` ran the flow (lyrics check off) with other stems on the 91 `ok` library songs, and
compared it with their `karaoke.json` (gabox, overlap 16). So "lost" (over 2 s off) is against the current flow, not
a person's timing. Time: separation only, on the AAC `original.m4a`, RTX 3060 Ti.

| Stems (and the original)    | Vietnamese, 70 songs: lines within 0.3 s | lost | songs with no lost line | ok   | English, 21 songs: lines within 0.3 s | lost | songs with no lost line | ok  | time a song |
| --------------------------- | ---------------------------------------- | ---- | ----------------------- | ---- | ------------------------------------- | ---- | ----------------------- | --- | ----------- |
| the original only           | 99.5%                                    | 8    | 89%                     | 93%  | 78%                                   | 77   | 43%                     | 10% | –           |
| BS-RoFormer, overlap 2      | 99.7%                                    | 3    | 96%                     | 100% | 98.1%                                 | 2    | 95%                     | 81% | 1:44        |
| BS-RoFormer, overlap 4      | 99.8%                                    | 2    | 97%                     | 100% | 98.2%                                 | 1    | 95%                     | 86% | 3:19        |
| **Mel-Band RoFormer (Kim)** | 99.8%                                    | 2    | 97%                     | 99%  | 98.6%                                 | 0    | 100%                    | 90% | 0:52        |

- Kim at overlap 2 won (song-pipeline.md). Its 2 Vietnamese lost lines (Ước Gì line 42, Chiec Khan Gio Am line 39)
  are lost by every stem tried, the original included: probably gabox's timing is the wrong one (not checked by ear).
- On one song (Em Dạo Này, 4 min): Kim overlap 1 0:34, 2 0:39, 4 1:13; BS-RoFormer overlap 1 0:47, 2 1:19, 4 2:32.
  Overlap 1 (no overlap at the chunk joins) and Kim at 4 were not run on every song: too little gain.
- **Music − Karaoke** (no model): the Karaoke tracks of the karaoke videos are another render of the backing, not the
  original less the voice. On 49 videos the music fell by 17 dB at best (about half didn't match at all); spectral
  subtraction (by level per frequency) sounded broken to Sam.
