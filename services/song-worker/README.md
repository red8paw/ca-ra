# song-worker

Python worker for the song pipeline (D35, D48). It runs on the Windows GPU PC. Every 10 s it claims the next
queued job in Supabase and runs its step. When the step succeeds, Supabase queues the next one:

| Step        | Does                                                                     | Runs in                     |
| ----------- | ------------------------------------------------------------------------ | --------------------------- |
| `audio`     | yt-dlp downloads the mp3, demucs splits vocals / instrumental, uploads 3 | `ca-ra-models` (demucs)     |
| `lyrics`    | plain lyrics from LRCLIB (exact match, then search)                      | the worker                  |
| `alignment` | stable-ts times every word on the vocals, uploads `karaoke.json`         | `ca-ra-models` (`align.py`) |

A model that crashes, fails or hangs (time limit: 20 min) fails only its job. The admin sees the error on the song
page and can retry. The worker goes on with the next job.

## Files

| File         | What                                                                        |
| ------------ | --------------------------------------------------------------------------- |
| `worker.py`  | the loop: claim → step → complete or fail                                   |
| `steps.py`   | the three steps, and `run()`: a child process with a time limit             |
| `api.py`     | Supabase: the job functions and the bucket                                  |
| `lrclib.py`  | lyrics search                                                               |
| `align.py`   | stable-ts; runs in the models env                                           |
| `karaoke.py` | stable-ts output → `karaoke.json`, and the checks that fail a bad alignment |
| `*_test.py`  | pytest, next to the code                                                    |
| `envs/*.yml` | the two conda envs                                                          |

## Set up (once per PC)

1. Install [Miniforge](https://conda-forge.org/download/) (conda with the free conda-forge channel), and
   put `yt-dlp` and `ffmpeg` on PATH. Node + pnpm too (D25). On Windows, run the commands below in the
   **Miniforge Prompt** (or run `conda init` once), so `conda` is found.
2. Create the envs (the models env downloads torch with CUDA: a few GB):

   ```sh
   pnpm --filter @ca-ra/song-worker envs
   ```

3. Copy `.env.example` to `.env` in this folder and paste the secret key (Supabase → Project Settings → API Keys).
   Never commit it, and keep it on this PC only.

## Run

```sh
pnpm worker          # from the repo root; Ctrl+C to stop
```

Ctrl+C fails the current job ("The worker was stopped during this job"), so the admin can retry it. After
"Stopped", conda and pnpm print `KeyboardInterrupt` / `Command failed`: that is normal.

The first `audio` and `alignment` jobs download the models (large-v3 is 3 GB), so they are slow.
On this Mac (CPU, no GPU), demucs needs about 2 min per minute of song per pass: a 4-min song (4 passes) passes
the 20-min limit, so test on the Mac with a short song.
If downloads fail with a YouTube error, update yt-dlp (`yt-dlp -U`, or how you installed it).

## Test

```sh
pnpm --filter @ca-ra/song-worker py:test     # pytest, no model needed (also in CI)
```

The SQL functions have contract tests in `packages/supabase-api` (D46, rules 17 and 18).
