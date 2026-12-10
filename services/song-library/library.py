"""The main song pipeline (D83): turns a music library of .flac files into the karaoke library, one step
at a time. Each step skips what is already done, so a stopped run goes on where it was. <song> is its ISRC.

  songs <folder>  library/songs.json: one entry per .flac in the folder and its subfolders, from its tags
  separate        library/<song>/original.m4a, vocals.m4a, instrumental.m4a (gabox v2, AAC 256 kbps)
  lyrics          library/<song>/lyrics.txt: the best of the LYRICS tag and LRCLIB's versions, edited by Claude till
                  it is what is sung (unless already clean); lyrics.json, its log. No lyrics.txt → a person writes it
  align           library/<song>/status.json (ok or check) and karaoke.json (alignment-bench's flow)
  upload          the ok songs' files and a 600 px cover.jpg → s3://<S3_BUCKET>/<song>/ (settings in .env)
  publish         the uploaded songs → Supabase's songs table, added or updated (settings in .env)
"""

import functools
import json
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.request
from pathlib import Path
from urllib.error import HTTPError

HERE = Path(__file__).parent
LIBRARY = HERE / "library"
# The alignment flow lives in the bench, where it is measured; align imports it from there.
BENCH = HERE.parent / "alignment-bench"
SONGS_JSON = LIBRARY / "songs.json"
# The same rule as the check on songs.id (supabase/migrations).
ISRC = re.compile(r"[A-Z]{2}[A-Z0-9]{3}[0-9]{7}")
MODELS_DIR = HERE / "models"
# D82: the karaoke model, so the backing vocals stay in the instrumental. Overlap 16 as in the bench.
MODEL = "mel_band_roformer_karaoke_gabox_v2.ckpt"
STEMS = {"Vocals": "vocals", "Instrumental": "instrumental"}
# The app's files (D83): AAC 256 kbps, one lossy encode from the lossless source or the model's wav.
FILES = ["original", *STEMS.values()]
BITRATE = "256k"
ENV_FILE = HERE / ".env"
# Any S3 API (D83: Sam's NAS). The AWS_ names are the AWS CLI's own: it reads them from its environment.
S3_SETTINGS = (
    "AWS_ENDPOINT_URL",
    "AWS_DEFAULT_REGION",
    "AWS_ACCESS_KEY_ID",
    "AWS_SECRET_ACCESS_KEY",
    "S3_BUCKET",
)
SUPABASE_SETTINGS = ("SUPABASE_URL", "SUPABASE_SECRET_KEY")
# vocals.m4a too, though the app never plays it (D42): Sam's choice, a copy off this PC.
UPLOADS = [*(f"{name}.m4a" for name in FILES), "karaoke.json", "cover.jpg"]
# The app shows covers small; the albums' are 3000 px, up to 4 MB.
COVER_PIXELS = 600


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
    cover = file.parent / "cover.jpg"
    return {
        # D83: the ISRC names the recording; file names repeat across albums.
        # Some tags write it with dashes (US-S1Z-99-00001).
        "id": tags.get("isrc", "").strip().upper().replace("-", ""),
        "file": str(file),
        "title": tags.get("title"),
        "artist": tags.get("artist"),
        "album": tags.get("album"),
        "year": tags.get("year") or tags.get("date", "")[:4] or None,
        "duration_seconds": round(probed["duration"]),
        "cover": str(cover) if cover.is_file() else None,
    }


def separate_command(source: Path, out: Path) -> list[str]:
    return (
        ["audio-separator", str(source), "-m", MODEL, "--mdxc_overlap", "16"]
        + ["--model_file_dir", str(MODELS_DIR), "--output_dir", str(out)]
        + ["--output_format", "WAV", "--custom_output_names", json.dumps(STEMS)]
    )


def encode_command(source: Path, out: Path) -> list[str]:
    # D63: AAC-LC, +faststart so it plays before the whole file is in.
    return (
        ["ffmpeg", "-v", "error", "-y", "-i", str(source), "-vn", "-c:a", "aac", "-b:a", BITRATE]
        + ["-movflags", "+faststart", str(out)]
    )


def load_songs() -> list[dict]:
    if not SONGS_JSON.is_file():
        sys.exit("No library/songs.json yet: run the songs step first.")
    return json.loads(SONGS_JSON.read_text(encoding="utf-8"))


def songs_step(folder: Path) -> None:
    files = sorted(folder.rglob("*.flac"))
    if not files:
        sys.exit(f"No .flac files in {folder}")
    by_id: dict[str, dict] = {}
    for file in files:
        probed = probe(file)
        song = to_song(file, probed)
        # shortcut: a file with no ISRC is skipped; give it another id when one turns up.
        if not song["id"]:
            print(f"No ISRC tag, skipped: {file}")
            continue
        if not ISRC.fullmatch(song["id"]):
            print(f"Not an ISRC ({song['id']}), skipped: {file}")
            continue
        if song["id"] in by_id:
            print(f"Same ISRC as {by_id[song['id']]['file']}, skipped: {file}")
            continue
        if not song["title"] or not song["artist"]:
            print(f"No title or artist tag, so it won't be published: {file}")
        if not song["cover"]:
            print(f"No cover.jpg: {file}")
        by_id[song["id"]] = song
    songs = list(by_id.values())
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
    # Needs the bench's conda env (ca-ra-alignment), as align does, and the Claude CLI.
    sys.path.insert(0, str(BENCH))
    import bench
    import flow
    import lrclib
    import lyrics_loop

    run_flow = flow.load(check_lyrics=False)
    songs = load_songs()
    person, failed, tokens = [], [], {"input": 0, "output": 0}
    for n, song in enumerate(songs, 1):
        folder = LIBRARY / song["id"]
        out, log = folder / "lyrics.txt", folder / "lyrics.json"
        # Never overwrite: lyrics fixed by hand stay. A lyrics.json means Claude is done: a person writes the rest.
        if out.is_file() or log.is_file() or not (folder / "vocals.m4a").is_file():
            continue
        print(f"== {n}/{len(songs)} {song['id']} {song['title']}", flush=True)
        entry = {"dir": folder}
        audio = functools.cache(lambda stem: bench.audio(entry, stem))
        try:
            tag = probe(Path(song["file"]))["tags"].get("lyrics", "")
            done = lyrics_loop.find(audio, lrclib.versions(song, tag), song, run_flow)
        # One bad song shouldn't stop a long run (LRCLIB, ffmpeg, the GPU, the Claude CLI).
        except Exception as error:
            failed.append(f"{song['id']}: {error!r}")
            continue
        log.write_text(json.dumps(done, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        if done["verdict"] == "done":
            out.write_text(done["lyrics"], encoding="utf-8")
        else:
            person.append(f"{song['id']} {song['artist']} - {song['title']}: {done['verdict']}")
        for name in tokens:
            tokens[name] += done["tokens"].get(name, 0)
        used = f"{done['tokens'].get('input', 0)} in, {done['tokens'].get('output', 0)} out"
        print(f"   {done['verdict']}, {len(done['rounds'])} rounds, Claude tokens {used}", flush=True)
    print(f"Claude tokens: {tokens['input']} in, {tokens['output']} out")
    if person:
        print("\n".join(["No lyrics.txt: write it by hand (a draft is in lyrics.json):", *person]))
    if failed:
        print("\n".join(["Failed:", *failed]))


def to_karaoke(lines: list[list[str]], timings: list[list[tuple[float, float]]]) -> dict:
    """The flow's word times → karaoke.json v2.0, what the player reads (syncedLyricsSchema in lyrics-core)."""
    words: list[dict] = []
    out_lines: list[dict] = []
    for line, line_timings in zip(lines, timings, strict=True):
        first = len(words)
        for index, (word, (start, end)) in enumerate(zip(line, line_timings, strict=True)):
            words.append(
                {
                    "text": word,
                    "start": round(float(start), 3),
                    "end": round(float(end), 3),
                    "lineIndex": len(out_lines),
                    "wordIndex": index,
                }
            )
        out_lines.append(
            {
                "text": " ".join(line),
                "start": words[first]["start"],
                "end": words[-1]["end"],
                "wordStartIndex": first,
                "wordEndIndex": len(words) - 1,
            }
        )
    starts = [line["start"] for line in out_lines]
    # The player finds the current line by binary search, so it rejects lines out of order.
    if starts != sorted(starts):
        raise ValueError("Lines are not sorted by start")
    return {"version": "2.0", "words": words, "lines": out_lines}


def to_status(done: dict, lines: list[list[str]]) -> dict:
    """The flow's result → status.json: check is the warning, a person looks at those songs."""
    check = [{"line": index + 1, "text": " ".join(lines[index])} for index in done["check"]]
    return {"status": done["status"], "check": check}


def summary(songs: list[dict]) -> str:
    """Each song that needs a person, then the count per status."""
    rows: list[str] = []
    counts: dict[str, int] = {}
    for song in songs:
        file = LIBRARY / song["id"] / "status.json"
        status = json.loads(file.read_text(encoding="utf-8")) if file.is_file() else {"status": "not aligned"}
        counts[status["status"]] = counts.get(status["status"], 0) + 1
        name = f"{song['id']} {song['artist']} - {song['title']}"
        for line in status.get("check", []):
            rows.append(f"check   {name}: line {line['line']}, {line['text']}")
        for error in status.get("errors", []):
            rows.append(f"lyrics  {name}: {error['start']} s, {error['why']}  {error['line'] or ''}".rstrip())
    return "\n".join([*rows, ", ".join(f"{name}: {count}" for name, count in counts.items())])


def align_step() -> None:
    # Needs the bench's conda env (ca-ra-alignment): torch, the models, the Claude CLI for the lyrics check.
    sys.path.insert(0, str(BENCH))
    import bench
    import flow

    # The lyrics step checked the lyrics against the singing (D83).
    run_flow = flow.load(check_lyrics=False)
    songs = load_songs()
    failed = []
    for n, song in enumerate(songs, 1):
        folder = LIBRARY / song["id"]
        lyrics, status = folder / "lyrics.txt", folder / "status.json"
        if not lyrics.is_file() or not all((folder / f"{s}.m4a").is_file() for s in ("vocals", "original")):
            continue
        # A lyrics.txt fixed by hand is newer than its status: align it again.
        if status.is_file() and status.stat().st_mtime >= lyrics.stat().st_mtime:
            continue
        print(f"== {n}/{len(songs)} {song['id']} {song['title']}", flush=True)
        entry = {"dir": folder}
        lines = bench.lyrics(entry)
        try:
            done = run_flow(lambda stem: bench.audio(entry, stem), lines)
            karaoke = to_karaoke(lines, done["lines"])
        # One bad song shouldn't stop a long run (ffmpeg, the GPU, the Claude CLI, a broken result).
        except Exception as error:
            failed.append(f"{song['id']}: {error!r}")
            continue
        text = json.dumps(karaoke, ensure_ascii=False) + "\n"
        (folder / "karaoke.json").write_text(text, encoding="utf-8")
        text = json.dumps(to_status(done, lines), ensure_ascii=False, indent=2) + "\n"
        status.write_text(text, encoding="utf-8")
        print(f"   {done['status']}", flush=True)
    print(summary(songs))
    if failed:
        print("\n".join(["Failed:", *failed]))


def load_env(file: Path) -> dict[str, str]:
    """KEY=value lines from the .env file; variables already set win."""
    values: dict[str, str] = {}
    if file.is_file():
        for line in file.read_text(encoding="utf-8").splitlines():
            key, equals, value = line.partition("=")
            if equals and not key.strip().startswith("#"):
                values[key.strip()] = value.strip()
    return {**values, **os.environ}


def cover_command(source: Path, out: Path) -> list[str]:
    fit = f"scale={COVER_PIXELS}:{COVER_PIXELS}:force_original_aspect_ratio=decrease"
    return ["ffmpeg", "-v", "error", "-y", "-i", str(source), "-vf", fit, "-q:v", "3", str(out)]


def sync_command(folder: Path, song_id: str, bucket: str) -> list[str]:
    # sync sends only new or changed files: a song aligned again sends its new karaoke.json.
    return (
        ["aws", "s3", "sync", str(folder), f"s3://{bucket}/{song_id}/", "--no-progress", "--exclude", "*"]
        + [arg for name in UPLOADS for arg in ("--include", name)]
    )


def is_ok(folder: Path) -> bool:
    status = folder / "status.json"
    return status.is_file() and json.loads(status.read_text(encoding="utf-8"))["status"] == "ok"


def upload_step() -> None:
    env = load_env(ENV_FILE)
    if missing := [name for name in S3_SETTINGS if not env.get(name)]:
        sys.exit(f"Set {', '.join(missing)} in {ENV_FILE} (see .env.example).")
    songs = [song for song in load_songs() if is_ok(LIBRARY / song["id"])]
    failed = []
    for n, song in enumerate(songs, 1):
        folder = LIBRARY / song["id"]
        print(f"== {n}/{len(songs)} {song['id']} {song['title']}", flush=True)
        cover = folder / "cover.jpg"
        try:
            if song["cover"] and not cover.is_file():
                # Into a temporary name first, so a stopped run never leaves half a cover that looks done.
                subprocess.run(cover_command(Path(song["cover"]), folder / "cover.tmp.jpg"), check=True)
                (folder / "cover.tmp.jpg").replace(cover)
            # The endpoint and the keys reach the AWS CLI through its environment, never its arguments.
            subprocess.run(sync_command(folder, song["id"], env["S3_BUCKET"]), check=True, env=env)
        except (subprocess.CalledProcessError, FileNotFoundError) as error:
            failed.append(f"{song['id']}: {error}")
    print(f"{len(songs) - len(failed)} ok songs in s3://{env['S3_BUCKET']}/")
    if failed:
        print("\n".join(["Failed:", *failed]))


def to_row(song: dict, lyrics: str) -> dict:
    """The song's row in Supabase (supabase/migrations): its paths are the files upload sends to its folder."""
    sys.path.insert(0, str(BENCH))
    import text  # the bench's language rule; plain Python, no model

    def path(name: str) -> str:
        return f"{song['id']}/{name}"

    return {
        "id": song["id"],
        "title": song["title"],
        "artist": song["artist"],
        "language": text.language(text.lyric_lines(lyrics)),
        "duration_seconds": song["duration_seconds"],
        "lyrics": lyrics.strip(),
        "original_audio_path": path("original.m4a"),
        "instrumental_path": path("instrumental.m4a"),
        "vocals_path": path("vocals.m4a"),
        "synced_lyrics_path": path("karaoke.json"),
        "cover_path": path("cover.jpg"),
    }


def upsert_request(url: str, key: str, rows: list[dict]) -> urllib.request.Request:
    # An existing song gets the new values; published_at isn't sent, so an unpublished song stays hidden.
    # shortcut: lyrics an admin fixed in Supabase are overwritten by lyrics.txt; when the admin pages come back,
    # send the lyrics only for new songs.
    return urllib.request.Request(
        f"{url.rstrip('/')}/rest/v1/songs?on_conflict=id",
        data=json.dumps(rows, ensure_ascii=False).encode("utf-8"),
        method="POST",
        # The secret key skips RLS (the pipeline is trusted code, D46); a header, never the URL.
        headers={
            "apikey": key,
            "Content-Type": "application/json",
            "Prefer": "resolution=merge-duplicates,return=minimal",
        },
    )


def publish_step() -> None:
    env = load_env(ENV_FILE)
    if missing := [name for name in SUPABASE_SETTINGS if not env.get(name)]:
        sys.exit(f"Set {', '.join(missing)} in {ENV_FILE} (see .env.example).")
    # Upload makes cover.jpg before it sends the song: a song with one went through upload.
    songs = [s for s in load_songs() if is_ok(LIBRARY / s["id"]) and (LIBRARY / s["id"] / "cover.jpg").is_file()]
    # One bad row fails the whole request: a song the database would refuse is listed, not sent.
    untagged = [s for s in songs if not s["title"] or not s["artist"]]
    songs = [s for s in songs if s not in untagged]
    rows = [to_row(song, (LIBRARY / song["id"] / "lyrics.txt").read_text(encoding="utf-8")) for song in songs]
    try:
        with urllib.request.urlopen(upsert_request(env["SUPABASE_URL"], env["SUPABASE_SECRET_KEY"], rows)):
            pass
    except HTTPError as error:
        sys.exit(f"Supabase: HTTP {error.code} {error.read().decode('utf-8', 'replace')}")
    print(f"{len(rows)} songs in Supabase")
    if untagged:
        print("\n".join(["No title or artist tag, not published:", *(s["file"] for s in untagged)]))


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
        case ["align"]:
            align_step()
        case ["upload"]:
            upload_step()
        case ["publish"]:
            publish_step()
        case _:
            sys.exit(__doc__)
