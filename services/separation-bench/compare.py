"""Splits one song with each model below at its best settings, then AAC 256 kbps, so they can be
compared by ear (D82): result/<song>/<model>-<settings>-<stem>.m4a, and times.txt."""

import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).parent
MODELS_DIR = HERE / "models"
BITRATE = "256k"

# The two models that won the listening test (D82); audio-separator, 16 overlapping windows each
# (their default is 8 or less).
ROFORMERS = [
    # Takes all vocals out, backing vocals too: the cleanest beat, best for vocal-heavy songs (bolero).
    "model_bs_roformer_ep_317_sdr_12.9755.ckpt",
    # Karaoke: the lead vocal out, the backing vocals stay: a fuller beat for many-layer songs.
    "mel_band_roformer_karaoke_gabox_v2.ckpt",
]
ROFORMER_SETTINGS = "overlap16"


def stem_label(model: str, wav: str) -> str:
    """What a model's wav holds, from its name: audio-separator puts (Vocals) or (Instrumental) in it."""
    instrumental = "(instrumental)" in wav.lower()
    if "karaoke" in model:
        return "instrumental-with-backing" if instrumental else "lead-vocals"
    return "instrumental" if instrumental else "vocals"


def commands(source: Path, wavs: Path) -> list[tuple[str, str, list[str]]]:
    """(model, settings, command) for each run; each writes its wavs to wavs/<model>."""
    runs = []
    for ckpt in ROFORMERS:
        model = ckpt.removesuffix(".ckpt")
        runs.append(
            (
                model,
                ROFORMER_SETTINGS,
                ["audio-separator", str(source), "-m", ckpt, "--mdxc_overlap", "16"]
                + ["--model_file_dir", str(MODELS_DIR), "--output_dir", str(wavs / model)]
                + ["--output_format", "WAV"],
            )
        )
    return runs


def encode(wav: Path, out: Path) -> None:
    # The worker's encode (steps.encode_command), at 256 kbps.
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-vn", "-c:a", "aac", "-b:a", BITRATE]
        + ["-movflags", "+faststart", str(out)],
        check=True,
    )


def main(source: Path) -> None:
    # UTF-8 for Vietnamese file names on Windows, here and in the models (as the worker's CHILD_ENV).
    os.environ["PYTHONUTF8"] = "1"
    sys.stdout.reconfigure(encoding="utf-8")
    if not source.is_file():
        sys.exit(f"Not a file: {source}")
    song = HERE / "result" / source.stem
    wavs = song / "wav"
    times: list[str] = []
    for model, settings, command in commands(source, wavs):
        print(f"== {model} ({settings})", flush=True)
        start = time.monotonic()
        try:
            subprocess.run(command, check=True)
        except subprocess.CalledProcessError as error:
            # One broken model shouldn't cost the others' results (a full run takes ~30 min).
            times.append(f"{model}-{settings}: failed (exit {error.returncode})")
            continue
        seconds = round(time.monotonic() - start)
        times.append(f"{model}-{settings}: {seconds // 60}:{seconds % 60:02d}")
        for wav in sorted((wavs / model).glob("*.wav")):
            encode(wav, song / f"{model}-{settings}-{stem_label(model, wav.name)}.m4a")
    # ~500 MB of wav per song; the m4a files are what we listen to.
    shutil.rmtree(wavs, ignore_errors=True)
    (song / "times.txt").write_text("\n".join(times) + "\n", encoding="utf-8")
    print("\n".join(times), f"\nDone: {song}", sep="\n")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit('Usage: pnpm --filter @ca-ra/separation-bench compare "<path to .flac or .mp3>"')
    main(Path(sys.argv[1]))
