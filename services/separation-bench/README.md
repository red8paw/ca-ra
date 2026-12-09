# separation-bench

Compare vocal separation models by ear on one song, before changing song-library's model. It splits the song with
each model at its best settings and encodes every result to AAC 256 kbps. The models, why, and the times:
[docs/benches/separation.md](../../docs/benches/separation.md).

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

To try a dropped model again, add it back to `compare.py` (demucs also needs `demucs` in `envs/separation.yml`).

## Test

```sh
pnpm --filter @ca-ra/separation-bench py:test
```
