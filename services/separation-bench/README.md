# separation-bench

Compare vocal separation models by ear on one song (D82), before changing the worker's model
(`services/song-worker`, D63). It splits the song with each model at its best settings and encodes every result to AAC
256 kbps.

## Set up (once)

In the Miniforge Prompt (or Anaconda Prompt), from the repo root:

```sh
pnpm --filter @ca-ra/separation-bench envs     # the ca-ra-separation env: torch with CUDA, a few GB
```

## Run

```sh
pnpm --filter @ca-ra/separation-bench compare "F:\musics\…\song.flac"
```

Any file ffmpeg reads (`.flac`, `.mp3`, …). A lossless file is the fairest test. The results go to
`result/<song name>/` (not in git):

- `<model>-<settings>-<stem>.m4a`: what to listen to;
- `times.txt`: how long each model took.

The models' raw wav output is deleted after the encode (about 500 MB per song).

The first run downloads each checkpoint into `models/` (not in git).

## The models

Two models, chosen by ear from six on six songs (D82):

| Model                                  | Kind                       | Stems                                  | Best for                                      |
| -------------------------------------- | -------------------------- | -------------------------------------- | --------------------------------------------- |
| `model_bs_roformer_ep_317_sdr_12.9755` | BS-RoFormer                | vocals, instrumental                   | vocal-heavy songs (bolero): the cleanest beat |
| `mel_band_roformer_karaoke_gabox_v2`   | Mel-Band RoFormer, karaoke | lead vocals, instrumental with backing | many-layer songs: backing vocals stay         |

**Settings:** `--mdxc_overlap 16` (audio-separator's default is 8 or less).

**Round 1** (six models, six songs, several listeners, 2026-12-05):

- Vocal-heavy songs (bolero, ~90 % vocal): `model_bs_roformer_ep_317_sdr_12.9755`. It takes all vocals out, backing
  vocals too, so the beat is clean.
- Many-layer songs: a Mel-Band karaoke model. The backing vocals stay in the beat, so it isn't boring.
- gabox v2 over aufr33_viperx: the same network (Mel-Band RoFormer, 384 wide, 6 deep, 60 bands). gabox v2 is newer
  (2025-07 vs 2024) and leaves less in the beat, where extra backing can sound like noise. On the hardest song
  (Lam Trường - Đôi Giày Vải) its beat is quieter but has less noise. MVSEP's karaoke table scores "gabox" (version not
  given) 9.67 lead vocals / 15.06 beat with backing, aufr33_viperx 9.45 / 14.84.

## Times

RTX 3060 Ti, separation only, overlap 16, measured 2026-12-05 on six songs of about 3 to 5 min:

| Model                                  | Time per song |
| -------------------------------------- | ------------- |
| `model_bs_roformer_ep_317_sdr_12.9755` | 9 to 15 min   |
| `mel_band_roformer_karaoke_gabox_v2`   | 4 to 7 min    |

## Dropped models

Tried in round 1 (six songs, several listeners, 2026-12-05) and removed from the code. Listeners picked one model for
vocal-heavy songs and one for many-layer songs; the others weren't picked for either. Time: the average per song, on
songs of 4:14 on average.

| Model                                                 | Kind                       | Settings   | Time | Why dropped                                                        |
| ----------------------------------------------------- | -------------------------- | ---------- | ---- | ------------------------------------------------------------------ |
| `htdemucs_ft` (still the worker's model, D63)         | demucs                     | 10 shifts  | 6:47 | not picked for either kind of song                                 |
| `vocals_mel_band_roformer` (Kim)                      | Mel-Band RoFormer          | overlap 16 | 5:21 | not picked for either kind of song                                 |
| `mel_band_roformer_karaoke_aufr33_viperx_sdr_10.1956` | Mel-Band RoFormer, karaoke | overlap 16 | 5:04 | same network as gabox v2, older (2024); more noise on Đôi Giày Vải |
| `bs_roformer_karaoke_frazer_becruily`                 | BS-RoFormer, karaoke       | overlap 16 | 7:57 | not picked for either kind of song                                 |

To try one again, add it back to `compare.py` (demucs also needs `demucs` in `envs/separation.yml`).

## Test

```sh
pnpm --filter @ca-ra/separation-bench py:test
```
