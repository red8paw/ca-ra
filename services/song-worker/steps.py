"""The three steps (D35). Each takes a claimed job and an empty folder, and returns the outputs
for complete_job: values, and local files that worker.py uploads. The models run in child
processes: a crash or a hang fails only the job."""

import json
import os
import signal
import subprocess
import threading
from collections import deque
from contextlib import suppress
from pathlib import Path
from typing import Any

import karaoke
import lrclib
from api import Api, Job

HERE = Path(__file__).parent
MODELS_ENV = "ca-ra-models"
# conda sets CONDA_EXE when it starts the worker (package.json).
CONDA = os.environ.get("CONDA_EXE") or "conda"
# Each child gets at most this long; a job stays well under fail_stale_jobs' 2 hours (D48).
DOWNLOAD_SECONDS = 10 * 60
MODEL_SECONDS = 30 * 60
# The bucket takes files up to 20 MB (initial migration): about 8½ min of mp3 at 320 kbps.
MAX_FILE_BYTES = 20 * 1024 * 1024
# UTF-8 for Vietnamese text on Windows; unbuffered, so the output shows live; no progress bars,
# which never end their line.
CHILD_ENV = {**os.environ, "PYTHONUTF8": "1", "PYTHONUNBUFFERED": "1", "TQDM_DISABLE": "1"}


class StepFailed(Exception):
    pass


def kill_tree(child: subprocess.Popen[str]) -> None:
    """Kills the child and its own children: `conda run` starts the model in a grandchild."""
    if os.name == "nt":
        subprocess.run(["taskkill", "/F", "/T", "/PID", str(child.pid)], capture_output=True)
    else:
        with suppress(ProcessLookupError):
            os.killpg(child.pid, signal.SIGKILL)


def run(name: str, command: list[str], timeout: float) -> None:
    """Runs a command, prints its output live, and kills it after `timeout` seconds."""
    print("$", " ".join(command), flush=True)
    last_lines: deque[str] = deque(maxlen=15)
    timed_out = threading.Event()
    with subprocess.Popen(
        command,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        encoding="utf-8",
        errors="replace",
        env=CHILD_ENV,
        # Its own process group, so kill_tree reaches the grandchildren (POSIX; Windows uses taskkill).
        start_new_session=os.name != "nt",
    ) as child:

        def stop() -> None:
            timed_out.set()
            kill_tree(child)

        timer = threading.Timer(timeout, stop)
        timer.start()
        try:
            assert child.stdout is not None
            for line in child.stdout:
                print("  " + line, end="", flush=True)
                last_lines.append(line.rstrip())
            child.wait()
        finally:
            timer.cancel()
            # Ctrl+C, or an error here: don't leave a model running on the GPU.
            if child.poll() is None:
                kill_tree(child)

    if timed_out.is_set():
        raise StepFailed(f"{name} took longer than {timeout / 60:g} min and was stopped.")
    if child.returncode != 0:
        output = "\n".join(last_lines)
        raise StepFailed(f"{name} failed (exit code {child.returncode}). Last output:\n{output}")


def check_size(file: Path) -> None:
    """Fails before demucs, which would make two more files of the same size, all too big to upload."""
    size = file.stat().st_size
    if size > MAX_FILE_BYTES:
        raise StepFailed(
            f"The song is too long: {file.name} is {size / 1024 / 1024:.0f} MB, and the bucket takes "
            f"files up to {MAX_FILE_BYTES // 1024 // 1024} MB (about 8½ min at 320 kbps)."
        )


def in_models_env(*command: str) -> list[str]:
    # --no-capture-output: else conda holds the output until the end, and breaks UTF-8 on Windows.
    return [CONDA, "run", "--no-capture-output", "-n", MODELS_ENV, *command]


def audio(job: Job, api: Api, work: Path) -> dict[str, Any]:
    """yt-dlp + demucs (v1 steps 01 and 03): the original, the instrumental and the vocals."""
    original = work / "original.mp3"
    duration = work / "duration.txt"
    url = f"https://www.youtube.com/watch?v={job.song.youtube_video_id}"
    # YouTube needs a JS runtime; yt-dlp only looks for deno by default, and Node is already here.
    run(
        "yt-dlp",
        ["yt-dlp", "--no-playlist", "--no-progress", "--js-runtimes", "node"]
        + ["-f", "bestaudio", "-x", "--audio-format", "mp3"]
        + ["--audio-quality", "320K", "-o", str(work / "original.%(ext)s")]
        + ["--print-to-file", "after_move:duration", str(duration), url],
        DOWNLOAD_SECONDS,
    )
    check_size(original)
    # htdemucs_ft separates vocals better than htdemucs; --shifts 4 averages 4 passes (v1's choice).
    run(
        "demucs",
        in_models_env("demucs", "-n", "htdemucs_ft", "--two-stems=vocals", "--shifts", "4")
        + ["--mp3", "--mp3-bitrate", "320", "--out", str(work), "--filename", "{stem}.{ext}"]
        + [str(original)],
        MODEL_SECONDS,
    )
    stems = work / "htdemucs_ft"
    instrumental = (stems / "no_vocals.mp3").rename(work / "instrumental.mp3")
    vocals = (stems / "vocals.mp3").rename(work / "vocals.mp3")
    return {
        "duration_seconds": round(float(duration.read_text().strip())),
        "original_audio_path": original,
        "instrumental_path": instrumental,
        "vocals_path": vocals,
    }


def lyrics(job: Job, api: Api, work: Path) -> dict[str, Any]:
    return {"lyrics": lrclib.find_lyrics(job.song.title, job.song.artist)}


def alignment(job: Job, api: Api, work: Path) -> dict[str, Any]:
    """stable-ts on the vocals (align.py), then karaoke.json."""
    if job.song.vocals_path is None or job.song.lyrics is None:
        raise StepFailed("The song has no vocals or no lyrics yet.")
    vocals = work / "vocals.mp3"
    api.download(job.song.vocals_path, vocals)
    # A file, not an argument: lyrics are long and `conda run` mangles some characters on Windows.
    lyrics_file = work / "lyrics.txt"
    lyrics_file.write_text(job.song.lyrics, encoding="utf-8")
    aligned = work / "align.json"
    run(
        "stable-ts",
        in_models_env("python", str(HERE / "align.py"), str(vocals), str(lyrics_file))
        + [job.song.language, str(aligned)],
        MODEL_SECONDS,
    )

    synced = karaoke.convert(json.loads(aligned.read_text(encoding="utf-8")), job.song)
    out = work / "karaoke.json"
    out.write_text(json.dumps(synced, ensure_ascii=False), encoding="utf-8")
    return {"synced_lyrics_path": out}


STEPS = {"audio": audio, "lyrics": lyrics, "alignment": alignment}
