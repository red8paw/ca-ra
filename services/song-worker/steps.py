"""The three steps (D35). Each takes a claimed job and an empty folder, and returns the outputs
for complete_job: values, and local files that worker.py uploads. The models run in child
processes: a crash or a hang fails only the job."""

import json
import os
import signal
import subprocess
import threading
from collections import deque
from collections.abc import Callable
from contextlib import suppress
from dataclasses import dataclass
from functools import partial
from pathlib import Path, PurePosixPath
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
ENCODE_SECONDS = 5 * 60
# The bucket takes files up to 20 MB (initial migration).
MAX_FILE_BYTES = 20 * 1024 * 1024
# AAC files come out a few % over their bitrate (2.5% in the D63 dry run): keep a margin.
SIZE_MARGIN = 1.1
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


@dataclass(frozen=True)
class AudioSettings:
    """From the worker's .env (D63)."""

    bitrate_kbps: int
    cookies_file: Path | None = None


def max_seconds(bitrate_kbps: int) -> int:
    """The longest song whose files fit in the bucket: about 16 min at 160 kbps."""
    return int(MAX_FILE_BYTES * 8 / (bitrate_kbps * 1000) / SIZE_MARGIN)


def check_duration(seconds: float, bitrate_kbps: int) -> None:
    """Fails before demucs, so a song too long for the bucket doesn't use the GPU for nothing."""
    limit = max_seconds(bitrate_kbps)
    if seconds > limit:

        def mm_ss(s: float) -> str:
            return f"{int(s) // 60}:{int(s) % 60:02d}"

        raise StepFailed(
            f"The song is too long: {mm_ss(seconds)}. At {bitrate_kbps} kbps, the bucket's "
            f"{MAX_FILE_BYTES // 1024 // 1024} MB limit fits songs up to {mm_ss(limit)}."
        )


def download_command(url: str, work: Path, cookies_file: Path | None) -> list[str]:
    """YouTube's best audio as it is (Opus or AAC), not re-encoded: demucs and ffmpeg read it."""
    # A Premium login gets the "high" formats (about 260 kbps, not 135). yt-dlp saves refreshed
    # cookies back to the file.
    cookies = ["--cookies", str(cookies_file)] if cookies_file else []
    # YouTube needs a JS runtime; yt-dlp only looks for deno by default, and Node is already here.
    return (
        ["yt-dlp", "--no-playlist", "--no-progress", "--js-runtimes", "node", *cookies]
        + ["-f", "bestaudio", "-o", str(work / "source.%(ext)s")]
        + ["--print-to-file", "after_move:filepath", str(work / "source.txt")]
        + ["--print-to-file", "after_move:duration", str(work / "duration.txt"), url]
    )


def encode_command(source: Path, out: Path, bitrate_kbps: int) -> list[str]:
    """AAC in .m4a plays in every browser (D63)."""
    # +faststart puts the index first, so the browser starts playing before the whole file is in.
    return (
        ["ffmpeg", "-v", "error", "-y", "-i", str(source), "-vn"]
        + ["-c:a", "aac", "-b:a", f"{bitrate_kbps}k", "-movflags", "+faststart", str(out)]
    )


def in_models_env(*command: str) -> list[str]:
    # --no-capture-output: else conda holds the output until the end, and breaks UTF-8 on Windows.
    return [CONDA, "run", "--no-capture-output", "-n", MODELS_ENV, *command]


def audio(job: Job, api: Api, work: Path, settings: AudioSettings) -> dict[str, Any]:
    """yt-dlp + demucs (v1 steps 01 and 03), then AAC (D63): the original, the instrumental and
    the vocals."""
    url = f"https://www.youtube.com/watch?v={job.song.youtube_video_id}"
    run("yt-dlp", download_command(url, work, settings.cookies_file), DOWNLOAD_SECONDS)
    source = Path((work / "source.txt").read_text(encoding="utf-8").strip())
    seconds = float((work / "duration.txt").read_text().strip())
    check_duration(seconds, settings.bitrate_kbps)
    # htdemucs_ft separates vocals better than htdemucs; --shifts 4 averages 4 passes (v1's choice).
    # It writes wav (needs soundfile): it can't write AAC, and one lossy encode beats two.
    run(
        "demucs",
        in_models_env("demucs", "-n", "htdemucs_ft", "--two-stems=vocals", "--shifts", "4")
        + ["--out", str(work), "--filename", "{stem}.{ext}", str(source)],
        MODEL_SECONDS,
    )
    stems = work / "htdemucs_ft"
    inputs = {
        "original_audio_path": (source, "original"),
        "instrumental_path": (stems / "no_vocals.wav", "instrumental"),
        "vocals_path": (stems / "vocals.wav", "vocals"),
    }
    outputs: dict[str, Any] = {"duration_seconds": round(seconds)}
    for field, (file, name) in inputs.items():
        out = work / f"{name}.m4a"
        run("ffmpeg", encode_command(file, out, settings.bitrate_kbps), ENCODE_SECONDS)
        outputs[field] = out
    return outputs


def lyrics(job: Job, api: Api, work: Path) -> dict[str, Any]:
    return {"lyrics": lrclib.find_lyrics(job.song.title, job.song.artist)}


def alignment(job: Job, api: Api, work: Path) -> dict[str, Any]:
    """stable-ts on the vocals (align.py), then karaoke.json."""
    if job.song.vocals_path is None or job.song.lyrics is None:
        raise StepFailed("The song has no vocals or no lyrics yet.")
    # Its own name: songs made before D63 have mp3 vocals.
    vocals = work / PurePosixPath(job.song.vocals_path).name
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


def make_steps(settings: AudioSettings) -> dict[str, Callable[[Job, Api, Path], dict[str, Any]]]:
    return {"audio": partial(audio, settings=settings), "lyrics": lyrics, "alignment": alignment}
