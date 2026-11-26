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

Expected: every test passes (51 on 2026-11-19), including the one that kills a hung model with its child processes
(`taskkill`).

## 6. Start the worker

```bat
pnpm worker
```

Expected: `Waiting for jobs (Ctrl+C to stop)`. Give it a job: approve a request, or paste a YouTube link in the admin's
**Add song** tab (D64). Within 10 s the log shows each step in order:

```
audio: <artist> - <title> (job …)
Uploaded <song id>/original-<ms>.m4a   (and instrumental-<ms>.m4a, vocals-<ms>.m4a)
Saved to the database: duration_seconds, original_audio_path, instrumental_path, vocals_path
audio done
lyrics: …   →   Saved to the database: lyrics   →   lyrics done
alignment: … →  Uploaded <song id>/karaoke-<ms>.json  →  Saved to the database: synced_lyrics_path  →  alignment done
```

The first run downloads the models (demucs ~320 MB, Whisper large-v3 ~3 GB), so it is slow; then a 4-min song takes a
few minutes. The song is then in **review** on the admin song page.

## If something fails

| What you see                                               | Fix                                                                                                                                                                                   |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `'conda' is not recognized`                                | Use the Miniforge Prompt (or run `conda init` once and open a new terminal).                                                                                                          |
| `Not found: yt-dlp` (or ffmpeg) when the worker starts     | Open a new terminal after `winget install`; check with `yt-dlp --version`.                                                                                                            |
| torch shows `+cpu` or `cuda.is_available()` is `False`     | `conda run -n ca-ra-models pip install --force-reinstall torch==2.8.0 torchaudio==2.8.0 --index-url https://download.pytorch.org/whl/cu128`, then check again. Old driver: update it. |
| A job fails with `took longer than 30 min`                 | The model ran on the CPU: check the GPU (step 3).                                                                                                                                     |
| `yt-dlp failed … Sign in to confirm` or `unavailable`      | Update yt-dlp: `winget upgrade yt-dlp.yt-dlp`. Then Retry on the song page.                                                                                                           |
| A job fails with `The song is too long`                    | The bucket takes files up to 20 MB (about 16 min at 160 kbps). Pick a shorter video.                                                                                                  |
| A job fails with `CUDA out of memory`                      | Close other GPU apps (games, browsers with video), then Retry.                                                                                                                        |
| The worker prints a Traceback about Supabase, then goes on | Network or Supabase was down; it tries again every 10 s. Check `.env` if it never stops.                                                                                              |
| A job stays `running` after the worker was killed          | After 2 hours the worker fails it; then Retry works. Ctrl+C fails it at once.                                                                                                         |
