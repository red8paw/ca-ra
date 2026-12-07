# How the flow is measured

## Test songs

- **Vietnamese:** the song-library's songs (`song-library/library/<song>/`), 65 with right lyrics. Reference: the
  line starts in each `.flac`'s `SYNCEDLYRICS` tag (LRC, made by people), read once into `cache/<song>.tags.json`.
  01 and 40 have none; 11 and 19 are left out (`BAD_REFERENCES` in `bench.py`: made for another recording).
- **English:** the 20 English songs of JamendoLyrics MultiLang (Durand et al., ICASSP 2023), every word's start
  and end timed by people. `python jamendo.py download`, then `python jamendo.py separate` (in the
  `ca-ra-separation` env) → `data/jamendo/<song>/`. Each track has its own Creative Commons licence (most NC or
  ND): tests only, not in git.

## Alignment score (`score.py`)

- Vietnamese: LRC times line starts only, so the score is about each line's first word. Some references are
  shifted for the whole song (32 and 43: 0.8 s late; 26: 12 s early), so each song is scored after its own median
  offset; `offset` and `big offsets` (songs over 0.5 s) are reported apart. Lyrics and reference words are matched
  as two sequences; only reference lines whose first word is in the lyrics count.
- English: every word against JamendoLyrics, no offset removed. `AAE`: mean seconds off of word starts; `PCO`:
  words within 0.3 s; a word with no time counts as 10 s off.

| Column              | Meaning                                                                   |
| ------------------- | ------------------------------------------------------------------------- |
| hit@0.3, @0.5, @1.0 | lines whose first word starts within 0.3 / 0.5 / 1 s                      |
| lost                | lines over 2 s off, or untimed: the viewer sees the wrong line            |
| clean songs         | songs with no lost line                                                   |
| last line           | songs whose last line isn't lost                                          |
| untimed, pileup     | words with no time; words in runs of 4+ starting under 80 ms apart        |
| silent              | words whose time is mostly silence in the vocals                          |
| auto-OK, false OK   | songs with no line to check (`verify.py`); those of them with a lost line |
| lines to check      | lines a person would check                                                |

`untimed`, `pileup`, `silent` and the lines to check need no reference, so they work on any song.

## Lyrics test (`lyrics_eval.py`)

`python lyrics_eval.py <code|claude> [song filter] [every n-th song]` checks every song with right lyrics as it is
(a report is a false alarm), then once per mistake made on purpose (`corrupt.py`): a missing line, a missing
chorus, a cut ending, an extra line from another song, 3 wrong words in a line, two blocks of 4 lines swapped. A
mistake is found when a report names a wrong line, or its time overlaps the singing whose lines are missing (± 2 s).

"Every 3rd song" picks other songs when `BAD_LYRICS` changes: the 23-song Vietnamese sample in the docs was picked
before 4 songs joined it.

## Bad lyrics found in the library

| Song                         | Problem                                                    | Now                                 |
| ---------------------------- | ---------------------------------------------------------- | ----------------------------------- |
| 01 Viết Tình Ca              | lines sorted A to Z, repeats gone                          | fixed in `lyrics.txt`: sung order   |
| 40 Hái Hoa Rừng Cho Em       | the same                                                   | fixed                               |
| 09 Vầng Trăng Khóc           | the second round (3:07 to 4:44) missing                    | fixed: added                        |
| 44 Chuyện Tình Không Dĩ Vãng | the last line cut short                                    | fixed, as in `SYNCEDLYRICS`         |
| 65 Ước Gì                    | 3 lines nobody sings                                       | fixed: removed                      |
| 54 Tình Thôi Xót Xa          | from 2:10 the singer sings verses the lyrics lack          | `BAD_LYRICS`, left out of the score |
| 60 Nếu Như Anh Đến           | another song's lyrics                                      | `BAD_LYRICS`                        |
| 67 Hoang Mang                | the sung intro (0:10 to 0:44) missing                      | `BAD_LYRICS`                        |
| 74 Lâu Đài Tình Ái           | lines sorted A to Z                                        | `BAD_LYRICS`                        |
| 11 Hơn Cả Yêu                | the intro is sung about 6 times, the lyrics have it once   | `BAD_LYRICS`                        |
| 19 Anh Ơi Ở Lại              | another version's lyrics ("em" and "anh" swapped)          | `BAD_LYRICS`                        |
| 38 Qua Cơn Mê                | the last 3 lines are sung twice, the lyrics have them once | `BAD_LYRICS`                        |

The fixes are in `song-library/library/<song>/lyrics.txt` (git-ignored); the `.flac` tag keeps the original, and
the lyrics test uses it as a real case. 01, 09, 40 and 44 are skipped there until their tags are read again (the
`.flac` files moved).
