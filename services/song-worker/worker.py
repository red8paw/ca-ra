"""The song worker (D48): every 10 s it claims the next queued job and runs its step.

A step that fails, crashes or hangs fails its job; the worker goes on with the next one.
Start it with `pnpm --filter @ca-ra/song-worker start` (README.md).
"""

import os
import shutil
import sys
import tempfile
import time
import traceback
from collections.abc import Callable
from contextlib import suppress
from datetime import datetime
from pathlib import Path
from typing import Any

from pydantic import BaseModel, Field, FilePath, HttpUrl

from api import R2, Api, Job
from steps import CONDA, AudioSettings, make_steps

HERE = Path(__file__).parent
POLL_SECONDS = 10

Step = Callable[[Job, Api, Path], dict[str, Any]]


class Env(BaseModel):
    SUPABASE_URL: HttpUrl
    SUPABASE_SECRET_KEY: str = Field(min_length=1)
    R2_ACCOUNT_ID: str = Field(min_length=1)
    R2_BUCKET: str = Field(min_length=1)
    R2_ACCESS_KEY_ID: str = Field(min_length=1)
    R2_SECRET_ACCESS_KEY: str = Field(min_length=1)
    # D63: the AAC bitrate of the 3 audio files, and a Premium login for YouTube's best audio.
    AUDIO_BITRATE_KBPS: int = Field(default=160, ge=64, le=320)
    YT_COOKIES_FILE: FilePath | None = None


def load_env(file: Path) -> Env:
    """KEY=value lines from the .env file; variables already set win."""
    values: dict[str, str] = {}
    if file.exists():
        for line in file.read_text(encoding="utf-8").splitlines():
            key, equals, value = line.partition("=")
            if equals and not key.strip().startswith("#"):
                values[key.strip()] = value.strip()
    return Env.model_validate({**values, **os.environ})


def log(message: str) -> None:
    print(f"{datetime.now():%H:%M:%S} {message}", flush=True)


def upload_files(api: Api, job: Job, outputs: dict[str, Any]) -> dict[str, Any]:
    """Uploads the files a step made, and puts their bucket paths in the outputs."""
    uploaded: dict[str, Any] = {}
    for name, value in outputs.items():
        if isinstance(value, Path):
            value = api.upload(job.song.id, value)
            log(f"Uploaded {value}")
        uploaded[name] = value
    return uploaded


def run_once(api: Api, steps: dict[str, Step]) -> bool:
    """Runs the next queued job. False when there is none."""
    if stale := api.fail_stale_jobs():
        log(f"Failed {stale} job(s) that ran for over 2 hours")
    job = api.claim_job()
    if job is None:
        return False

    try:
        log(f"{job.step}: {job.song.artist} - {job.song.title} (job {job.job_id})")
        # The models write big files: an empty folder per job, deleted after it.
        with tempfile.TemporaryDirectory(prefix="ca-ra-", ignore_cleanup_errors=True) as work:
            # 1. The step: download, run the model.
            outputs = steps[job.step](job, api, Path(work))
            # 2. Its files go to the bucket first, so the database never points to a missing file.
            outputs = upload_files(api, job, outputs)
        # 3. The database: the song's new fields, the job succeeded, the next step queued.
        api.complete_job(job.job_id, outputs)
        log(f"Saved to the database: {', '.join(outputs)}")
    except KeyboardInterrupt:
        # Offline, this fails too: stop anyway; fail_stale_jobs fails the job later.
        with suppress(Exception):
            api.fail_job(job.job_id, "The worker was stopped during this job.")
        raise
    except Exception as error:
        traceback.print_exc()
        api.fail_job(job.job_id, f"{type(error).__name__}: {error}")
        log(f"{job.step} failed")
        return True

    log(f"{job.step} done")
    return True


def main() -> None:
    # Vietnamese titles in the log must not crash a Windows console.
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # type: ignore[union-attr]
    env = load_env(HERE / ".env")
    missing = [tool for tool in ("yt-dlp", "ffmpeg", CONDA) if shutil.which(tool) is None]
    if missing:
        sys.exit(f"Not found: {', '.join(missing)}. Install it and add it to PATH (README.md).")

    r2 = R2(
        account_id=env.R2_ACCOUNT_ID,
        bucket=env.R2_BUCKET,
        access_key_id=env.R2_ACCESS_KEY_ID,
        secret_access_key=env.R2_SECRET_ACCESS_KEY,
    )
    api = Api(str(env.SUPABASE_URL).rstrip("/"), env.SUPABASE_SECRET_KEY, r2)
    steps = make_steps(AudioSettings(env.AUDIO_BITRATE_KBPS, env.YT_COOKIES_FILE))
    cookies = "with YouTube cookies" if env.YT_COOKIES_FILE else "without YouTube cookies"
    log(f"Audio: AAC {env.AUDIO_BITRATE_KBPS} kbps, {cookies}")
    log("Waiting for jobs (Ctrl+C to stop)")
    try:
        while True:
            try:
                ran = run_once(api, steps)
            except Exception:
                # Supabase or the network is down: try again later.
                traceback.print_exc()
                ran = False
            if not ran:
                time.sleep(POLL_SECONDS)
    except KeyboardInterrupt:
        log("Stopped")


if __name__ == "__main__":
    main()
