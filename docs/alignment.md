# Alignment quality

How well the song-worker's word timings (stable-ts) match the singing, and what is fixed. The pipeline itself is in
[`decisions/song-pipeline.md`](decisions/song-pipeline.md).

**2026-12-07:** the alignment bench (D84, [`services/alignment-bench`](../services/alignment-bench/README.md))
measured stable-ts against CTC aligners on 65 Vietnamese and 20 English songs: 6% of Vietnamese lines lost against
under 1% with the bench's flow, 21% of English lines against 2%. The plan below is replaced by it.

## State (2026-11-19)

- 35 songs: 32 aligned, 29 published. All 32 were aligned again on 2026-11-18 with the A/C fix below.
- **No constant offset.** Line starts after a pause match the voice to a median of ±50 ms in 27 of 32 songs (budget:
  ±100 ms). Cá Hồi Hoang songs look 0.15–0.25 s late, from few samples: check by ear.
- **Pile-ups (B) are the main problem left:** 114 of 1,363 lines (8%) in 18 songs.

## Problem types

| Type                    | What the viewer sees                                                                                                      | State                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| **A. Parked last word** | The last word waits for the next line (3–45 s later): the line hangs with one grey word. It was sung at once, often held. | **Fixed** in `karaoke.py` (`fix_split_lines`): ~50 lines before, 8 lines now. |
| **B. Pile-up**          | stable-ts loses the singer: 2–8 lines flash by in under a second, and while they are sung, nothing lights up.             | **Open.**                                                                     |
| **C. Early first word** | The first word lights up 4–35 s early, often in silence; the rest of the line comes later.                                | **Fixed** with A (~10 lines before).                                          |
| **D. Sung, no lyric**   | A part is sung but no lyric shows: dropped by `drop_unaligned_ending`, or missing from the LRCLIB text.                   | **Open.** Needs the ear; the numbers can't see it.                            |

- **What starts a pile-up:** backing vocals in `( )` and "ooh / ah / yeah" parts. stable-ts aligns them after the lead
  line, not over it.
- **Not problems:** long words on held notes ("Đường" 3.8 s), 1.5–2.5 s pauses inside a line, and quiet "singing"
  after the last lyric 10–20 dB below the voice (instruments leaking into the vocals file).

## Songs to check by ear

Pile-ups (B), worst first, % of lines (2026-11-19):

| Song                                                             | B lines  | Notes from the 2026-11-18 review                                            |
| ---------------------------------------------------------------- | -------- | --------------------------------------------------------------------------- |
| Maroon 5 – Sunday Morning                                        | 32 (63%) | The first verse and "Ah, yeah, yeah" (2:26–3:25); 3 backing parts in `( )`. |
| Cá Hồi Hoang – Cuộc Đời Còn Bao Nhiêu Điều Mình Sẽ Mãi Chưa Làm? | 8 (31%)  | The last 8 lines pile up at 2:53; sung 2:58–3:51.                           |
| Thành Đồng – Dắt Em Về Mặt Trăng (not published)                 | 17 (30%) | The "Ah-ah-ah" part and the verse after it (0:31–1:36); again at 3:26.      |
| Ngọt – Khắp Xung Quanh                                           | 8 (18%)  | 8 lines at 2:07, sung 1:40–2:04.                                            |
| Cá Hồi Hoang – Hiệu Ứng Bắt Đầu Lại                              | 8 (16%)  | 1:36 and 1:52.                                                              |
| Hozier – Too Sweet                                               | 9 (16%)  | The "ooh / whoa-oh" lines at 1:47 and 3:27.                                 |
| Lady Gaga, Bruno Mars – Die With A Smile                         | 6 (15%)  | 6 lines at 3:15, sung 3:16–3:53.                                            |
| Coldplay – In My Place                                           | 5 (13%)  | 6 lines lit in silence at 1:23; sung 1:40–1:56.                             |

10 more songs have 1–4 pile-up lines. 14 songs have none.

Sung, no lyric (D): Adam Levine – No One Else Like You (the ending, 2:57–3:21, dropped); Lope Dope – Fuu Và Biển
(3:42–4:18) and Vũ Thanh Vân – Em Không (40 s after 4:52): LRCLIB's text likely misses a part.

## Next

1. Sam decides the flow (D84, `alignment-bench/flow.py`); then larger samples for the Claude and Whisper checks.
2. A lyrics check that finds wrong words in English songs (open, see the bench's README).
3. Add the flow to `song-library` (D83) as its alignment step, with the status and the lines to check per song.

## How it was measured

- **2026-11-18 review** (before the A/C fix; scripts not in the repo): per word, the share of its time the vocals are
  within 30 dB of the song's loud level; in-line gaps over 3 s; runs of 4+ words under 80 ms; loud vocal runs of 3+ s
  with no word within 0.3 s; line starts after a 0.5 s pause against the nearest voice onset.
- **2026-11-19** (after the fix, timings only, no audio): in-line gaps over 3 s (A, C) and runs of 4+ words under 80 ms
  (B), on every song's current `karaoke.json`. The B counts mark every line in a run, so they don't compare one to one
  with the review's 66 B lines.
