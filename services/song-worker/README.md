# song-worker

Python worker for the song pipeline (D35, D48). It runs on the Windows GPU PC. Every 10 s it claims the next
queued job in Supabase and runs its step. When the step succeeds, Supabase queues the next one:

| Step        | Does                                                            | Runs in                     |
| ----------- | --------------------------------------------------------------- | --------------------------- |
| `audio`     | yt-dlp downloads, demucs splits, ffmpeg makes AAC `.m4a` (D63)  | `ca-ra-models` (demucs)     |
| `lyrics`    | plain lyrics from LRCLIB (exact match, then search)             | the worker                  |
| `alignment` | stable-ts times every word on the vocals, writes `karaoke.json` | `ca-ra-models` (`align.py`) |

After each step, the worker (`run_once` in `worker.py`):

1. uploads the step's files to the private R2 bucket (D81): `<song id>/original-<ms>.m4a`,
   `instrumental-<ms>.m4a`, `vocals-<ms>.m4a`, `karaoke-<ms>.json` (`api.upload`, a new name each try, D29);
2. saves the results in the database (`complete_job`): the song's new fields, the job `succeeded`, the next step
   queued. The log shows `Uploaded …` and `Saved to the database: …`.

A model that crashes, fails or hangs (time limit: 30 min) fails only its job. The admin sees the error on the song
page and can retry. The worker goes on with the next job.

## Files

| File         | What                                                                        |
| ------------ | --------------------------------------------------------------------------- |
| `worker.py`  | the loop: claim → step → upload files → save to the database (or fail)      |
| `steps.py`   | the three steps, and `run()`: a child process with a time limit             |
| `api.py`     | Supabase: the job functions; R2: the song files                             |
| `lrclib.py`  | lyrics search                                                               |
| `align.py`   | stable-ts; runs in the models env                                           |
| `karaoke.py` | stable-ts output → `karaoke.json`, and the checks that fail a bad alignment |
| `*_test.py`  | pytest, next to the code                                                    |
| `envs/*.yml` | the two conda envs                                                          |

## Set up (once per PC)

Windows GPU PC, step by step with checks: [WINDOWS.md](WINDOWS.md). In short:

1. Install [Miniforge](https://conda-forge.org/download/) (conda with the free conda-forge channel), and
   put `yt-dlp` and `ffmpeg` on PATH. Node + pnpm too (D25). On Windows, run the commands below in the
   **Miniforge Prompt** (or run `conda init` once), so `conda` is found.
2. Create the envs (the models env downloads torch with CUDA: a few GB):

   ```sh
   pnpm --filter @ca-ra/song-worker envs
   ```

3. Copy `.env.example` to `.env` in this folder and paste the Supabase secret key (Project Settings → API Keys) and the R2 keys (R2 → Manage API tokens).
   Never commit it, and keep it on this PC only.
   Optional (D63): `AUDIO_BITRATE_KBPS` (default 160) and `YT_COOKIES_FILE`, a YouTube Premium cookie file for
   better source audio. When the worker starts, its log shows both: `Audio: AAC 160 kbps, with YouTube cookies`.

## Run

```sh
pnpm worker          # from the repo root; Ctrl+C to stop
```

Ctrl+C fails the current job ("The worker was stopped during this job"), so the admin can retry it. After
"Stopped", conda and pnpm print `KeyboardInterrupt` / `Command failed`: that is normal.

The first `audio` and `alignment` jobs download the models (large-v3 is 3 GB), so they are slow.
On this Mac (CPU, no GPU), demucs needs about 2 min per minute of song per pass: a 4-min song (4 passes) passes
the 30-min limit, so test on the Mac with a short song.
If downloads fail with a YouTube error, update yt-dlp (`yt-dlp -U`, or how you installed it).

## Test

```sh
pnpm --filter @ca-ra/song-worker py:test     # pytest, no model needed (also in CI)
```

The SQL functions have contract tests in `packages/backend-api` (D46, rules 17 and 18).
