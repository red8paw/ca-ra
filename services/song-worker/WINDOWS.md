# Set up the song worker on Windows

For Sam and Claude Code on the GPU PC. Follow the steps in order; each ends with a check. If a check fails, see
[If something fails](#if-something-fails). How the worker works: [README.md](README.md) and D48.

## 1. Install the tools

In **PowerShell**:

```powershell
winget install --id Git.Git -e
winget install --id GitHub.cli -e
winget install --id OpenJS.NodeJS.LTS -e
winget install --id CondaForge.Miniforge3 -e
winget install --id yt-dlp.yt-dlp -e
winget install --id Gyan.FFmpeg -e
npm install -g pnpm
```

Close PowerShell and open a new one (so PATH is updated). Check:

```powershell
git --version; node -v; pnpm -v; yt-dlp --version; ffmpeg -version; nvidia-smi
```

Every command prints a version. `nvidia-smi` shows the GPU and a driver version: the models use CUDA 12.8, which
needs driver **570 or newer**. If it is older, update the NVIDIA driver first.

## 2. Get the code

The repo is private, so sign in to GitHub first:

```powershell
gh auth login
gh repo clone red8paw/ca-ra
cd ca-ra
git switch song-worker    # until the branch is merged into main
```

## 3. Create the conda envs

From now on, use the **Miniforge Prompt** (Start menu), in the `ca-ra` folder. It knows `conda`.

```bat
pnpm --filter @ca-ra/song-worker envs
```

This takes a while: torch with CUDA is a few GB. Check that the models env sees the GPU:

```bat
conda run -n ca-ra-models python -c "import torch; print(torch.__version__, torch.cuda.is_available(), torch.cuda.get_device_name(0))"
```

Expected: `2.8.0+cu128 True NVIDIA GeForce …`. If you see `+cpu` or `False`, see below.

## 4. The secret key

Copy `services\song-worker\.env.example` to `services\song-worker\.env` and paste the secret key (Supabase →
Project Settings → API Keys → secret). Only Sam pastes it; never commit it, never paste it into a chat.

## 5. Run the tests

```bat
pnpm --filter @ca-ra/song-worker py:test
```

Expected: `37 passed`. One test checks that a hung model is killed with all its child processes (`taskkill`):
this is the first time it runs on Windows.

## 6. First song: short, to check the whole chain

Start the worker and leave this window open:

```bat
pnpm worker
```

Expected: `Waiting for jobs (Ctrl+C to stop)`. To give it a job, either approve a song request on the admin
page, or run this in the Supabase dashboard (SQL Editor). It is a 52 s English song that LRCLIB knows:

```sql
with song as (
  insert into songs (youtube_video_id, title, artist, language)
  values ('-V54jzi8uXE', 'Sofia the First Main Title Theme', 'Cast - Sofia the First', 'en')
  returning id
)
insert into jobs (song_id, step) select id, 'audio' from song;
```

Within 10 s the worker log shows, in this order:

```
audio: Cast - Sofia the First - Sofia the First Main Title Theme (job …)
Uploaded <song id>/original.mp3   (and instrumental.mp3, vocals.mp3)
Saved to the database: duration_seconds, original_audio_path, instrumental_path, vocals_path
audio done
lyrics: …   →   Saved to the database: lyrics   →   lyrics done
alignment: … →  Uploaded <song id>/karaoke.json  →  Saved to the database: synced_lyrics_path  →  alignment done
```

The first run downloads the models (demucs ~320 MB, Whisper large-v3 ~3 GB), so it is slow. Later songs take a few
minutes on the GPU. Check on the admin song page: the song is in **review**, and the review player plays it with
lyrics.

## 7. A real song

Same as step 6, with a Vietnamese song from v1 (4 min):

```sql
with song as (
  insert into songs (youtube_video_id, title, artist, language)
  values ('gq5rusq-u2s', 'Ngã Tư Không Đèn', 'Trang', 'vi')
  returning id
)
insert into jobs (song_id, step) select id, 'audio' from song;
```

Expected: all three steps `done`. The same song aligned on the Mac gave 32 lines and 320 words, the same as v1.
Note how long demucs and stable-ts take on this GPU: the time limit is 30 min per model.

## 8. Clean up the test songs

```sql
delete from songs where youtube_video_id in ('-V54jzi8uXE', 'gq5rusq-u2s');  -- their jobs go too
```

The files stay in Storage (bucket `songs`, a folder per song id): delete those folders in the dashboard. Or keep
Ngã Tư Không Đèn and publish it from the admin page.

## If something fails

| What you see                                               | Fix                                                                                                                                                                                   |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `'conda' is not recognized`                                | Use the Miniforge Prompt (or run `conda init` once and open a new terminal).                                                                                                          |
| `Not found: yt-dlp` (or ffmpeg) when the worker starts     | Open a new terminal after `winget install`; check with `yt-dlp --version`.                                                                                                            |
| torch shows `+cpu` or `cuda.is_available()` is `False`     | `conda run -n ca-ra-models pip install --force-reinstall torch==2.8.0 torchaudio==2.8.0 --index-url https://download.pytorch.org/whl/cu128`, then check again. Old driver: update it. |
| A job fails with `took longer than 30 min`                 | The model ran on the CPU: check the GPU (step 3).                                                                                                                                     |
| `yt-dlp failed … Sign in to confirm` or `unavailable`      | Update yt-dlp: `winget upgrade yt-dlp.yt-dlp`. Then Retry on the song page.                                                                                                           |
| A job fails with `The song is too long`                    | The bucket takes files up to 20 MB (about 8½ min at 320 kbps). Pick a shorter video.                                                                                                  |
| A job fails with `CUDA out of memory`                      | Close other GPU apps (games, browsers with video), then Retry.                                                                                                                        |
| The worker prints a Traceback about Supabase, then goes on | Network or Supabase was down; it tries again every 10 s. Check `.env` if it never stops.                                                                                              |
| A job stays `running` after the worker was killed          | After 2 hours the worker fails it; then Retry works. Ctrl+C fails it at once.                                                                                                         |

## Not tested yet on Windows (for Claude on the PC)

Built and tested on the Mac only. Watch these on the first run and report what fails, with the worker log:

- `conda run --no-capture-output` started from Python (`steps.py`): output live, UTF-8 (Vietnamese) intact.
- `taskkill /F /T` stops the whole model process tree (the hang test in step 5).
- The torch CUDA 12.8 wheel from `--extra-index-url` in `envs/models.yml`.
- demucs and stable-ts on this GPU: speed, and that `TORCH_FORCE_NO_WEIGHTS_ONLY_LOAD` lets demucs load its models.
- Ctrl+C in the Miniforge Prompt: the current job becomes failed ("The worker was stopped during this job").
