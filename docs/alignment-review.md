# Alignment review: 32 songs (2026-11-18)

All songs re-processed with D63 (Premium source audio, AAC). Checked from `karaoke.json` and the vocals file: timing
rules from [`alignment-plan.md`](alignment-plan.md), plus the vocals' loudness under each lit word. Not by ear, so
"check by ear" marks what the numbers can't decide.

## Summary

- **149 of 1,363 lines (11%) have a problem a viewer would see.** 3 songs are clean, 16 have 1–4 bad lines, 13 have
  more.
- **No constant offset.** Line starts after a pause match the voice to a median of ±50 ms in 27 of 32 songs (budget:
  ±100 ms). Cá Hồi Hoang songs look 0.15–0.25 s late, from few samples: check by ear.
- Earlier notes said "no words dropped" and "first words were never moved". With 32 songs both happen (rare).

## Problem types

| Type                    | Lines         | What the viewer sees                                                                                                                    | Seen in                                                   |
| ----------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| **A. Parked last word** | ~50, 24 songs | The last word is held to the next line (3–45 s later). The line hangs with one grey word. It was sung right away, often as a held note. | Most songs. Worst: Đặt Trái Tim Lên Bàn (9×)              |
| **B. Pile-up**          | 66, 13 songs  | stable-ts loses the singer: 2–8 lines flash by in under a second, and while they are sung, nothing lights up.                           | Sunday Morning, Dắt Em Về Mặt Trăng, Cuộc Đời…, Hiệu Ứng… |
| **C. Early first word** | ~10, 8 songs  | The first word lights up 4–35 s early, often in silence; the rest of the line comes later.                                              | Don't Look Back In Anger, Có Thể, Too Sweet, When I Was…  |
| **D. Sung, no lyric**   | 4 songs       | The end (or a part) is sung but no lyric shows: dropped by `drop_unaligned_ending`, or missing from the LRCLIB text.                    | No One Else Like You, Em Không, Fuu Và Biển, Cuộc Đời…    |
| Trigger for B           | —             | Pile-ups start at backing vocals in `( )` and at "ooh / ah / yeah" parts. stable-ts aligns them after the lead line, not over it.       | Too Sweet, Dắt Em…, Anh Là Thằng Tồi, Tỉnh Táo, Ngã Tư…   |

Not problems: long words on held notes ("Đường" 3.8 s), 1.5–2.5 s pauses inside a line, and quiet "singing" after
the last lyric that is 10–20 dB below the voice: instruments leaking into the vocals file (Treo, Em Đau outros).

## Song by song

Worst first. % = lines with a visible problem. Times are m:ss in the song.

1. **Cá Hồi Hoang – Cuộc Đời Còn Bao Nhiêu Điều Mình Sẽ Mãi Chưa Làm? (42%).** B: the last 8 lines ("Một ngày mà
   em luôn mong" →) pile up at 2:53 in silence (54 words in 0.6 s); they are sung 2:58–3:51 with nothing lit.
   A: "mới" 0:30, "đồi" 0:38, "hết" 1:38.
2. **Maroon 5 – Sunday Morning (39%).** B in many places: 14 lines piled up, the first verse at 0:03–0:13, more at
   0:32, 1:00, 1:14, 1:23. "Ah, yeah, yeah" spans 59 s (2:26–3:25); singing 2:43–3:23 not lit. C: "In" 7 s early
   (0:25). Lyrics have 3 backing parts in `( )` and many "yeah". Worst English song.
3. **Thành Đồng – Dắt Em Về Mặt Trăng (27%).** B: the "Ah-ah-ah" part and the verse after it are lost. Singing
   0:31–1:28 is not lit; then 42 words of 7 lines pile up at 1:36. Again at 3:26 (24 words; singing 3:10–3:26 not
   lit).
4. **Ngọt – Khắp Xung Quanh (20%).** A: "về" 45 s late (1:20 → 2:04), "có..." 17 s (2:54). B: 8 lines pile up at 2:07
   (sung 1:40–2:04). One repeat of "mấy ai trở về" dropped. "Không ai theo" (1:02) lit in silence.
5. **Lady Gaga, Bruno Mars – Die With A Smile (20%).** B: 6 lines pile up at 3:15 (46 words), sung 3:16–3:53. C: "If"
   4.5 s early (3:06). A: intro "ooh", "you" 1:17.
6. **Cá Hồi Hoang – Hiệu Ứng Bắt Đầu Lại (18%).** B: 6 lines pile up at 1:36 (39 words), 3 more at 1:52. "Một phần
   cũng vì hiệu | ứng trốn chạy" split by 15 s. A: "chạy" 0:51, "thức" 1:31. Many short unlit sung parts 1:58–3:38:
   check by ear.
7. **Coldplay – In My Place (16%).** B: 6 lines (1:23–1:29) lit in silence and piled up; sung 1:40–1:56 with nothing
   lit. A: "own" 27 s late. "Yeah" (0:57) lit in silence.
8. **Oasis – Don't Look Back In Anger (15%).** C: "She" 35 s early (3:10; the line is sung at 3:45), "Take" 9 s
   early (1:34). A: "out" 1:03 and 2:34, "say" 4:31.
9. **Tùng – Đặt Trái Tim Lên Bàn (14%).** A ×9 in the chorus: "bàn" ×4, "trước" ×2, "tim" ×3, each 3–8 s.
   B: "(Ho-ho-ho-ho)" piles up at 4:36; singing 4:10–4:35 not lit. Last line "Vẫn" (5:56) lit in silence.
10. **Lope Dope – Fuu Và Biển (14%, long lines).** A: "khơi" 0:57, "man" 2:24. D: singing 3:42–4:18 after the last
    lyric (3:03): the LRCLIB text likely misses a part. Check by ear.
11. **Hozier – Too Sweet (14%).** B: the "ooh / whoa-oh" lines pile up at 1:47 (25 words, 5 lines) and 3:27.
    C: "I | take my whiskey neat" split by 20 s (3:27 → 3:48); singing in between not lit.
12. **Cá Hồi Hoang – Beertalks (11%).** A: "cần" 13 s (0:52) and 12 s (1:40). "Hãy đi tìm tôi vào một tối cuối
    tuần" (2:14) lit in silence; singing 2:28 and 2:44–2:56 not lit.
13. **Cá Hồi Hoang – Có Thể (11%).** C: "Bao" 15 s early (1:06 → 1:21). "Kìa cơn giông | ở nơi chân trời" split by
    29 s (2:22 → 2:51). B: 9 words at 2:17. Singing 3:00–3:16 not lit.
14. **Phùng Khánh Linh – Anh Là Thằng Tồi (11%).** A: "tồi" 11 s (1:25). "(Ah ah ah… ah)" spans 28 s; then 3 lines
    pile up at 3:07, sung 2:43–3:06.
15. **The Decemberists – Here I Dreamt I Was an Architect (10%).** A: "down" 0:48, "go" 1:58, "death" 3:20 (3–4 s,
    held notes). Mild.
16. **The Cassette – Treo (9%).** A: "lâu" 7 s (0:50), "đi" 6 s (0:59), "sau" 18 s (1:45), "anh" 18 s (3:48).
17. **Cá Hồi Hoang – Cô Ấy (8%).** A: "chương" 10 s (1:04) and 30 s (2:06).
18. **Kiên – Nghe Nhạc Anh Mỗi Khi Buồn (8%).** A: "buồn" 29 s (2:23), "trá" 16 s (3:18). "Thì anh vẫn thế" (4:01)
    lit in silence. One repeat of "buồn nghe nhạc anh mỗi khi" dropped.
19. **Ngọt – Thấy Chưa (7%).** A: "em" 0:58 and 3:30. "Sẽ có | ngày em thấy" split by 25 s (2:45 → 3:10): check by ear
    which side is right.
20. **Trang – Ngã Tư Không Đèn (6%).** A: "than" 0:46, "sai" 33 s (2:24). Backing "(thế nên chúng ta thôi đừng)" piled
    up in silence at 3:27.
21. **Thành Luke – Một Vườn Cây (6%).** A: "cây" 15 s (2:01). "Mấy năm nữa ta gặp lại" (0:41) starts ~3 s early.
22. **Ngọt – Chuyện Dở Dang (6%).** A: "đầu" 0:36, "lấy" 2:51 (~4 s). Mild.
23. **Ngọt – Em dạo này (6%).** A: "ta" 16 s (2:01, "Ta ta ta ta ta"), "nữa" 4.5 s (3:17).
24. **Bruno Mars – When I Was Your Man (5%).** B + C: "My pride, my ego…" piles up at 1:28 in silence, and "Caused a
    good strong" is lit 12 s early (the line is sung at 1:40).
25. **Cá Hồi Hoang – Tỉnh Táo (5%).** A: "hơn" 18 s (1:34) and 9 s (2:54). Backing "(em đang khóc…)" piles up at
    1:55. Singing 4:00–4:15 not lit: check by ear.
26. **Kiên Trịnh – Quả Tim Màu Lửa (4%).** A: the count-in's "four" 25 s late (0:06 → 0:31), "cháy" 14 s (1:41).
27. **Adam Levine – No One Else Like You (4%).** Intro "Oh, | woah-oh" split by 14 s. D: the ending "so fine 'cause
    you're so fine…" (23 words) is dropped, but it is sung 2:57–3:21.
28. **The Cassette – Tựa Đêm Nay (3%).** A: "mình" 41 s (3:14 → 3:55).
29. **Vũ Thanh Vân – Em Không (2%).** "vì em không | là gió" split by 7 s (4:26). D: 40 s sung after the last lyric
    (4:52): the LRCLIB text likely misses the outro.
30. **Đen – Anh Đếch Cần Gì Nhiều Ngoài Em (0%).** Clean.
31. **Phùng Khánh Linh – Em Đau (0%).** Clean (the unlit outro is leak, −12 dB).
32. **Cam – Lạch Cạch (0%).** Clean.

## How it was checked

Scripts (not in the repo yet): per word, the share of its time the vocals are within 30 dB of the song's loud level;
in-line gaps over 3 s; runs of 4+ words under 80 ms; loud vocal runs of 3+ s with no word within 0.3 s; line starts
after a 0.5 s pause against the nearest voice onset.
