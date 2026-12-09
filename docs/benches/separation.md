# Separation bench: two models

Notes of `services/separation-bench` ([README](../../services/separation-bench/README.md)). Decided by Sam on
2026-12-05, after a listening test. What the pipeline uses is in
[`song-pipeline.md`](../decisions/song-pipeline.md).

## The decision

Keep two models. Pick one per song, by how the song is made:

| Song                                     | Model                                  | Kind                       | Stems                                  |
| ---------------------------------------- | -------------------------------------- | -------------------------- | -------------------------------------- |
| Vocal-heavy (bolero, about 90 % vocal)   | `model_bs_roformer_ep_317_sdr_12.9755` | BS-RoFormer                | vocals, instrumental                   |
| Many layers (pop, ballad with a band, …) | `mel_band_roformer_karaoke_gabox_v2`   | Mel-Band RoFormer, karaoke | lead vocals, instrumental with backing |

Both run through audio-separator with `--mdxc_overlap 16` (its default is 8 or less).

## Why

- **BS-RoFormer for vocal-heavy songs.** It takes out all the vocals, backing vocals too. In bolero the voice is
  almost the whole song, so the beat must be clean: any voice left in it sounds like a ghost singer.
- **gabox v2 for many-layer songs.** A karaoke model keeps the backing vocals in the beat, so the beat isn't
  empty or boring when the lead voice is gone.
- **gabox v2, not aufr33_viperx.** The same network (Mel-Band RoFormer, 384 wide, 6 deep, 60 bands). gabox v2 is
  newer (2025-07 vs 2024) and leaves less in the beat, where extra backing can sound like noise. On the hardest
  song (Lam Trường - Đôi Giày Vải) its beat is quieter, with less noise. MVSEP's karaoke table: "gabox" (version not
  given) 9.67 lead vocals / 15.06 beat with backing; aufr33_viperx 9.45 / 14.84.
- **By ear, not by score.** Scores like SDR need the true stems as a reference, which we don't have, and they don't
  say how a song sounds.

## How it was tested (round 1, 2026-12-05)

Six models, six songs, several listeners, every model at overlap 16 (demucs: 10 shifts). Listeners picked one model
for vocal-heavy songs and one for many-layer songs.

## Rejected

Removed from `compare.py`. Time: the average per song, on songs of 4:14 on average (RTX 3060 Ti).

| Model                                                 | Kind                       | Time | Why                                                         |
| ----------------------------------------------------- | -------------------------- | ---- | ----------------------------------------------------------- |
| `htdemucs_ft` (the old worker's model)                | demucs                     | 6:47 | not picked for either kind of song                          |
| `vocals_mel_band_roformer` (Kim)                      | Mel-Band RoFormer          | 5:21 | not picked for either kind of song                          |
| `mel_band_roformer_karaoke_aufr33_viperx_sdr_10.1956` | Mel-Band RoFormer, karaoke | 5:04 | same network as gabox v2, older; more noise on Đôi Giày Vải |
| `bs_roformer_karaoke_frazer_becruily`                 | BS-RoFormer, karaoke       | 7:57 | not picked for either kind of song                          |

Also rejected: forking demucs (Meta archived it; the gains are in newer models).

## Cost

RTX 3060 Ti, separation only, overlap 16, measured 2026-12-05 on six songs of about 3 to 5 min:

| Model                                  | Time per song |
| -------------------------------------- | ------------- |
| `model_bs_roformer_ep_317_sdr_12.9755` | 9 to 15 min   |
| `mel_band_roformer_karaoke_gabox_v2`   | 4 to 7 min    |

## Where it is used

- `compare.py` runs both models.
- `services/song-library` uses only gabox v2 for now (Sam's call: one model to start). BS-RoFormer for bolero songs
  is not in the pipeline yet.
