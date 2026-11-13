# song-worker

Python pipeline (download, vocal separation, lyric alignment). Runs on a GPU PC.
Every ~10 s it claims the next queued job (`claim_job()`), runs the pipeline, uploads the files to the private
bucket, then marks the song `ready` and the job `done` (or `failed` with the error).

`package.json` is only a launcher: its scripts call conda. Python packages come from the conda envs.
The Supabase service-role key lives in this folder's `.env`, on the GPU PC only.
