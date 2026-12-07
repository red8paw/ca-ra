# The current solution

Accepted by Sam on 2026-12-07 as the direction, not as the final flow: "close to perfect alignment; the problem is
mostly wrong lyrics, which a person fixes easily". Next: rethink each step below, and build a stronger harness
around the model. This bench isn't used by the song worker or the song pipeline yet, so its decisions live here,
not in the repo's `docs/decisions`.

What was tried and dropped, with numbers: [tried.md](tried.md). How it is measured: [evaluation.md](evaluation.md).

## The flow (`flow.py`)

Lyrics and stems in; word times, or a lyrics error that says where, out.

| Step            | Code              | What                                                                                        | Result                       |
| --------------- | ----------------- | ------------------------------------------------------------------------------------------- | ---------------------------- |
| 1. language     | `text.language`   | Vietnamese if 20% of the words have Vietnamese marks, else English                          | `vi` or `en`                 |
| 2. lyrics check | `lyrics_check.py` | what the model hears against the lyrics, by time; then Claude judges the lines it reports   | errors → status `lyrics`     |
| 3. alignment    | `align.py`        | CTC forced alignment over the whole song: the language's model, both stems, silence penalty | a time and a confidence/word |
| 4. finish       | `finish.py`       | untimed words share the gaps; a held word stays lit until the voice stops                   | every word timed             |
| 5. verify       | `verify.py`       | lines the aligner is unsure of                                                              | `check` (some) or `ok`       |

## Results on the bench (right lyrics, 2026-12-07)

|                                           | Vietnamese (65 songs, 2,836 lines) | English (20 songs, 868 lines) |
| ----------------------------------------- | ---------------------------------- | ----------------------------- |
| lines within 0.5 s                        | 98%                                | 94%                           |
| lost lines (over 2 s off)                 | 12 (0.4%), 11 of them flagged      | 19 (2%), 17 flagged           |
| songs with no lost line                   | 89%                                | 60%                           |
| word start error, mean (AAE)              | –                                  | 0.20 s                        |
| songs with nothing to check (auto-OK)     | 63%                                | 20%                           |
| auto-OK songs with a lost line (false OK) | 1                                  | 0                             |
| lines to check                            | 3%                                 | 17%                           |
| time per song (models' output cached)     | 1.3 s                              | 1.0 s                         |

The English lost lines that are not flagged are in songs with other flagged lines, so no English song passes with
a lost line. The Vietnamese false OK is song 65, line 41: a stranded letter of "Ước".

Lyrics check, with Claude (small samples, see [evaluation.md](evaluation.md)):

| Songs reported / mistakes found | right lyrics | missing line | missing chorus | cut ending | extra line | wrong words | swapped blocks |
| ------------------------------- | ------------ | ------------ | -------------- | ---------- | ---------- | ----------- | -------------- |
| Vietnamese (23 songs)           | 4% (1)       | 65%          | 96%            | 87%        | 91%        | 74%         | 100%           |
| English (7 songs)               | 57%          | 43%          | 100%           | 71%        | 43%        | 29%         | 86%            |

The one Vietnamese song reported with "right" lyrics (19) has another version's lyrics: a real error, so no false
alarm. All 8 real cases of bad lyrics in the library were reported.

## Why each step

### 1. Language from the text

The lyrics are known before the audio is used, and Vietnamese has marks on most words. No model call. Songs with
some English words in a Vietnamese song stay Vietnamese (the 20% bar).

### 2. Lyrics check (`lyrics_check.py`)

Wrong lyrics are the main cause of bad karaoke: a right flow can't time words nobody sings. The check runs before
alignment and stops the song with a specific error (a line, or a time with missing words), so a person can fix it.

- **What is heard:** the step 3 model's own best guess per frame (greedy CTC), on the vocals stem and on both stems
  ("vocals" and "mix"). No second model: the model is already loaded and its output cached.
- **By time, not text order:** the lyrics are placed by the aligner, and each line is compared, letter by letter,
  with what was heard in its time. A chorus sung three times can't be matched to the wrong copy.
- **Wrong line:** under 50% alike for every listener, or under 85% with a word the aligner found almost nothing of
  (confidence under 0.02: 95% of lines with 3 wrong words have one under 0.01; right lines rarely do).
- **Missing words:** 4+ heard words in no line that the model is sure of (0.75: instrument noise scores 0.4–0.6,
  missing lyrics 0.85–1.0); or 6+ more words heard in a line's time than the line has (the next line was stretched
  over a missing chorus; 7 of 3,969 right lines reach it).
- **Not judged:** lines of only interjections ("Hoh", "La la"), and lines with English words in a Vietnamese song:
  the Vietnamese model can't hear them.
- **Claude as the judge:** the code alone reports 26% of Vietnamese songs with right lyrics (40% on all 68). Claude
  (`claude -p`, Sonnet, no tools, one call per song, ~1k tokens and ~5 s) reads each reported line, what was heard
  and the lines around it, and keeps only the lines where different words are sung. False alarms on the Vietnamese
  sample: 26% → 4% (the one left was real). Missing-words reports skip Claude: they had no false alarm, and Claude
  dropped real ones (the heard text of a stretched line contains the line). Answers are cached in `cache/claude/`.

### 3. Alignment (`align.py`)

- **CTC forced alignment:** every lyrics letter is placed in one path over the whole song, in order. A line can't
  be skipped and the last chorus can't be dropped. Whisper-based aligners were far behind (78% vs 98% of
  Vietnamese lines within 0.5 s) and 5 times slower.
- **A model per language:** each wins on its own language by a lot. Vietnamese: `nguyenvulebinh/lyric-alignment`
  (wav2vec2, trained on ~1,500 h of Vietnamese songs, with its own head: `load_vi`). English: torchaudio's
  `WAV2VEC2_ASR_LARGE_LV60K_960H` (LibriSpeech 960 h, WhisperX's English aligner). The multilingual MMS model was
  second on Vietnamese and last on English.
- **Both stems:** the average of the model's guesses on the vocals stem and the original mix. The vocals stem lacks
  lines a second voice sings (02, 46).
- **Silence penalty:** where the vocals stem is silent (30 dB under its loud level), every letter is 3 (log) less
  likely, so a word goes into a break only if nothing fits better. Vietnamese songs with no lost line 84% → 89%;
  English AAE 0.58 → 0.20 s (Pure Mids: 14.2 → 1.2 s, the path had drifted up to 57 s late). 2 and 5 were worse.
- **Onset rule:** a word whose first consonants are over 0.5 s before its vowel starts at the vowel (09: a weak "Đ"
  placed 30 s early). Songs with no lost line 80% → 84% at the time.
- **Confidence per word:** the model's mean probability of the word's letters where the path put them. Step 5 uses it.
- **Speed:** 30 s chunks with 1 s of context (a whole song doesn't fit in 8 GB). The models' output is cached per
  stem in `cache/emissions/`, so a rerun needs no GPU.

### 4. Finish (`finish.py`)

A karaoke needs every word lit, and a held note lit while it is sung. Words the model can't spell ("200") share
the gap around them; a word's end follows the voice up to the next word, at most 4 s (longer is a pause).

### 5. Verify (`verify.py`)

The flow must say which songs need nobody. A line goes to a person when the aligner's mean confidence over it is
under 0.2, or when an unsure first or last word is over 2 s from the rest of its line (30: "Cảm" placed in the
break before its line). Needs no reference, so it works on any song. Vietnamese: 11 of 12 lost lines flagged, for
3% of lines to check.

## Limits

By step: what to rethink next.

1. **Language:** a song half in English and half in Vietnamese uses one model for both halves. The bench has none.
2. **Lyrics check:**
   - English wrong words are mostly not found (29%), and 57% of English songs with right lyrics are reported. The
     English model hears singing badly ("carried away by all that you say" → "carry away by i esay"), so neither
     code nor Claude can tell a mishearing from a wrong line.
   - A missing single line is found 65% (Vietnamese) and 43% (English) of the time.
   - Interjection lines and English words in Vietnamese songs are never judged.
   - Claude costs a call per reported song (Pro plan limits), and its answer can vary between runs (cached here).
   - Measured on small samples (23 + 7 songs), on mistakes made on purpose plus 8 real cases.
3. **Alignment:**
   - The Vietnamese model is CC BY-NC 4.0: no commercial use.
   - Interjection and backing-vocal lines ("Haw oh woh", "aw ah aw") at a song's start or end are the most lost.
   - A first letter or word stranded far before its line (65 line 41) looks the same as a held vowel to the model.
   - The aligner places wrong words as surely as right ones, so step 5 can't replace step 2.
4. **Finish:** the 4 s cap and the voicing level are fixed numbers, not measured per song.
5. **Verify:** English needs more checks (17% of lines, 20% of songs with none); the English model's confidence
   separates right from wrong lines less well. One Vietnamese false OK in 65 songs.
6. **The bench:** Vietnamese references time line starts only (LRC), some made for another recording; English has
   20 songs from one source (JamendoLyrics), not karaoke-style pop. Results on thousands of songs are unknown.
