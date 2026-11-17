# D48: The song worker: one loop, models in child processes

- **Status:** accepted (Claude's recommendation; Sam: "write all the code based on your recommendation") ·
  2026-11-14 · audio files (points 6, 8) updated by D63
- **Tags:** worker, backend, supabase, testing, ci
- **Code:** `services/song-worker`, `supabase/migrations/20261114120000_worker_functions.sql`,
  `supabase/migrations/20261114140000_stale_jobs_after_two_hours.sql`,
  `supabase/migrations/20261114150000_fail_stale_jobs_for_one_song.sql`, `.github/workflows/ci.yml`
- **Related:** D08, D25, D26, D35, D36, D46

## Decision

1. **Loop.** Every 10 s the worker fails stale jobs, then claims the oldest queued job (`claim_job`) and:
   (1) runs its step in an empty temp folder; (2) uploads the step's files to the bucket; (3) calls `complete_job`
   (saves the outputs, queues the next missing step). Files go first, so the database never points to a missing
   file. Any error → `fail_job` (the error the admin reads). One job at a time. All steps run on the Windows GPU PC.
2. **Safe from the models.** demucs and stable-ts run in a child process (`conda run`), with a time limit (30 min, Sam;
   10 min for yt-dlp). A crash, a non-zero exit or a hang fails the job, kills the whole process tree (no model
   left on the GPU) and the worker goes on with the next job. Any other error in a step fails the job too. An error
   talking to Supabase is logged, and the loop tries again 10 s later. Ctrl+C fails the current job, then stops.
3. **Stuck jobs (D35's open point).** A job `running` for over 2 hours lost its worker (killed, PC off). Each loop
   calls `fail_stale_jobs()`, which fails it ("Timed out: the worker stopped during this job"), so Retry works
   again. A time limit, not "fail every running job at start", so two workers (Mac and PC) never fail each other's
   jobs. 2 hours, because an audio job can take ~55 min (download 10 + demucs 30 + uploads).
4. **SQL.** `claim_job` (`FOR UPDATE SKIP LOCKED`), `complete_job`, `fail_job`, `fail_stale_jobs`: one transaction
   each, `service_role` only (the secret key). They never take test rows (`[test]` / `[e2e]` titles), so a live
   worker can't break a test run on the shared project (D46).
5. **Two conda envs.** `ca-ra-worker` (Python 3.12, supabase-py, pydantic, httpx, pytest: no model) and
   `ca-ra-models` (torch 2.8, demucs 4.0.1, stable-ts 2.19.1; CUDA 12.8 on Windows). Channel conda-forge
   (Miniforge), so no Anaconda terms prompt.
6. **Steps, as in v1.** Audio: yt-dlp (mp3 320k) + demucs `htdemucs_ft --two-stems=vocals --shifts 4`. Lyrics:
   LRCLIB exact match, then search, but only a result whose name contains the title (v1 took the first result,
   which could be another song). Alignment: stable-ts `large-v3` on the vocals (v1's settings, but
   `remove_instant_words=False`), then `karaoke.json`. The last words stable-ts can't align (an outro the singer
   doesn't sing) come at the end with no duration, and `karaoke.py` drops them. v1's way (skip them, crash, drop
   them and retry) failed on a real song: each retry failed earlier (2026-11-14).
7. **The alignment checks its output** and fails the job with a message the admin can act on: no words; one line
   for many-line lyrics (line breaks lost); under 90% of the words aligned; lines not in time order. Lines with no
   words are dropped (they would break the player's schema).
8. **Files:** `<song id>/original.mp3`, `instrumental.mp3`, `vocals.mp3`, `karaoke.json` in the private bucket;
   a retry replaces them.
9. **Tests.** pytest for the pure parts and the loop (fake Api), next to the code as `*_test.py`, in CI (its own
   job). Contract tests (rules 17, 18) for the SQL functions on the hosted project. The models are checked by
   running the worker on a real song.

## Why

Sam's requirements: the worker runs on the Windows PC, polls Supabase, processes song by song and step by step, and
survives model crashes. A child process is the only reliable guard against a model that segfaults, runs out of GPU
memory or hangs: Python's `try` can't catch a crash in native code. The worker env stays small, so CI can test it.

## Rejected

- Models in the worker's process: a native crash would stop the worker.
- One env for everything: CI would install torch; a broken model install would break the loop too.
- Plain `httpx` instead of supabase-py: more code for RPC and Storage.
- Importing the v1 samples (slice A): the worker processes the same videos, with the fixed steps.
- Failing every `running` job at start: wrong as soon as two workers run.

## Consequences

- Songs over about 8½ min fail right after the download: an mp3 at 320 kbps passes the bucket's 20 MB limit.
  The limit stays (Sam, 2026-11-14: "20MB limit is hard limit"; no song in the catalogue is over 8 min).
- A worker whose computer sleeps during a job (a Mac's timers stop while asleep) can be failed as stale while it
  still runs. When it wakes, its `complete_job` is refused, but its upload has already replaced the song's files.
  Rare (two workers and a long sleep). Accepted for now: a path per job would leave old files in the bucket.
- The GPU PC needs Miniforge, yt-dlp and ffmpeg on PATH, Node + pnpm (D25), and `services/song-worker/.env`.
- First alignment downloads `large-v3` (3 GB) and the first demucs run its model: the first job is slow.
- Open: whether `stable-ts` or `whisperx` aligns better, and if `max_word_dur` / `token_step` help (v1 docs, not
  code). Revisit with real results.
- Open: jobs run one at a time; enough for the demo.
