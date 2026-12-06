"""The main song pipeline (D83): turns a folder of .flac files into the karaoke library, one step at a
time. Each step skips what is already done, so a stopped run goes on where it was.

  songs <folder>  library/songs.json: one entry per .flac, from its tags
  separate        library/<song>/original.m4a, vocals.m4a, instrumental.m4a (gabox v2, AAC 256 kbps)
  lyrics          library/<song>/lyrics.txt, from the file's LYRICS tag; none → add it by hand
"""

import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).parent
LIBRARY = HERE / "library"
SONGS_JSON = LIBRARY / "songs.json"
MODELS_DIR = HERE / "models"
# D82: the karaoke model, so the backing vocals stay in the instrumental. Overlap 16 as in the bench.
MODEL = "mel_band_roformer_karaoke_gabox_v2.ckpt"
STEMS = {"Vocals": "vocals", "Instrumental": "instrumental"}
# The app's files (D83): AAC 256 kbps, one lossy encode from the lossless source or the model's wav.
FILES = ["original", *STEMS.values()]
BITRATE = "256k"


def probe(file: Path) -> dict:
    """ffprobe's duration and tags; tag names lower-cased (FLAC files mix TITLE, title, …)."""
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration:format_tags", "-of", "json"]
        + [str(file)],
        check=True,
        capture_output=True,
        encoding="utf-8",
    ).stdout
    found = json.loads(out)["format"]
    return {
        "duration": float(found["duration"]),
        "tags": {k.lower(): v for k, v in found.get("tags", {}).items()},
    }


def to_song(file: Path, probed: dict) -> dict:
    tags = probed["tags"]
    return {
        # The file name is unique in the folder; two songs can share a title (two singers).
        "id": file.stem,
        "file": str(file),
        "title": tags.get("title"),
        "artist": tags.get("artist"),
        "album": tags.get("album"),
        "year": tags.get("year") or tags.get("date", "")[:4] or None,
        "duration_seconds": round(probed["duration"]),
        "isrc": tags.get("isrc"),
    }


def separate_command(source: Path, out: Path) -> list[str]:
    return (
        ["audio-separator", str(source), "-m", MODEL, "--mdxc_overlap", "16"]
        + ["--model_file_dir", str(MODELS_DIR), "--output_dir", str(out)]
        + ["--output_format", "WAV", "--custom_output_names", json.dumps(STEMS)]
    )


def encode_command(source: Path, out: Path) -> list[str]:
    # As the worker's encode (D63): AAC-LC, +faststart so it plays before the whole file is in.
    return (
        ["ffmpeg", "-v", "error", "-y", "-i", str(source), "-vn", "-c:a", "aac", "-b:a", BITRATE]
        + ["-movflags", "+faststart", str(out)]
    )


def load_songs() -> list[dict]:
    if not SONGS_JSON.is_file():
        sys.exit("No library/songs.json yet: run the songs step first.")
    return json.loads(SONGS_JSON.read_text(encoding="utf-8"))


def songs_step(folder: Path) -> None:
    files = sorted(folder.glob("*.flac"))
    if not files:
        sys.exit(f"No .flac files in {folder}")
    songs = [to_song(file, probe(file)) for file in files]
    for song in songs:
        if not song["title"] or not song["artist"]:
            print(f"No title or artist tag: {song['id']}")
    LIBRARY.mkdir(exist_ok=True)
    SONGS_JSON.write_text(json.dumps(songs, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(songs)} songs in {SONGS_JSON}")


def separate_step() -> None:
    songs = load_songs()
    failed = []
    for n, song in enumerate(songs, 1):
        folder = LIBRARY / song["id"]
        if all((folder / f"{name}.m4a").is_file() for name in FILES):
            continue
        print(f"== {n}/{len(songs)} {song['id']}", flush=True)
        # Into tmp first, so a stopped run never leaves a half-written file that looks done.
        tmp = folder / "tmp"
        shutil.rmtree(tmp, ignore_errors=True)
        start = time.monotonic()
        try:
            subprocess.run(separate_command(Path(song["file"]), tmp), check=True)
            sources = {"original": Path(song["file"])} | {s: tmp / f"{s}.wav" for s in STEMS.values()}
            for name, source in sources.items():
                subprocess.run(encode_command(source, tmp / f"{name}.m4a"), check=True)
            for name in FILES:
                (tmp / f"{name}.m4a").replace(folder / f"{name}.m4a")
        except (subprocess.CalledProcessError, FileNotFoundError) as error:
            # One bad file shouldn't stop a run of hours.
            failed.append(f"{song['id']}: {error}")
            continue
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
        seconds = round(time.monotonic() - start)
        print(f"   {seconds // 60}:{seconds % 60:02d}", flush=True)
    print("\n".join(["Failed:", *failed]) if failed else "All songs separated.")


def lyrics_step() -> None:
    missing = []
    for song in load_songs():
        out = LIBRARY / song["id"] / "lyrics.txt"
        # Never overwrite: lyrics fixed by hand stay.
        if out.is_file():
            continue
        text = probe(Path(song["file"]))["tags"].get("lyrics", "").strip()
        if not text:
            missing.append(song["id"])
            continue
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(text + "\n", encoding="utf-8")
    print("\n".join(["No LYRICS tag (add lyrics.txt by hand):", *missing]) if missing else "Lyrics done.")


if __name__ == "__main__":
    # UTF-8 for Vietnamese file names on Windows, here and in audio-separator (as in the bench).
    os.environ["PYTHONUTF8"] = "1"
    sys.stdout.reconfigure(encoding="utf-8")
    match sys.argv[1:]:
        case ["songs", folder]:
            songs_step(Path(folder))
        case ["separate"]:
            separate_step()
        case ["lyrics"]:
            lyrics_step()
        case _:
            sys.exit('Usage: python library.py songs "<folder of .flac>" | separate | lyrics')
