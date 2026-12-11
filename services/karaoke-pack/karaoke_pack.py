"""The karaoke pack pipeline (D87): karaoke videos (.mkv with a Music and a Karaoke audio track) into karaoke songs,
one step at a time, as song-library does (D83). Each step skips what is done, so a stopped run goes on where it was.
<song> is the video's file name for now: the pack has no ISRC (the id is Sam's call, later).

  audio <folder>   library/songs.json, and library/<song>/original.m4a and instrumental.m4a: the video's two
                   audio tracks as AAC (copied when it can be); title and artist from the file name
  separate         library/<song>/vocals.m4a: Kim's Mel-Band RoFormer, overlap 2, on the original (D86)
  lyrics [--no-claude]
                   library/<song>/lyrics.txt: the best of LRCLIB's versions (French ones dropped), edited by Claude
                   unless already clean; lyrics.json, its log. --no-claude: songs that need Claude wait for a run
                   with it. No lyrics.txt → a person writes it
  align            library/<song>/status.json (ok or check) and karaoke.json (alignment-bench's flow)
"""

import functools
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).parent
LIBRARY = HERE / "library"
SONGS_JSON = LIBRARY / "songs.json"
BENCH = HERE.parent / "alignment-bench"
# song-library's lyrics search (lrclib.py) and file writers (library.py), shared as they are.
sys.path[:0] = [str(HERE.parent / "song-library"), str(BENCH)]
import library  # noqa: E402
import lrclib  # noqa: E402
from text import key, language, lyric_lines  # noqa: E402

# D86: Kim's model takes out every voice; its checkpoint is already in separation-bench's models.
MODELS_DIR = HERE.parent / "separation-bench" / "models"
MODEL = "vocals_mel_band_roformer.ckpt"
OVERLAP = "2"
# D87: AAC, at most 256 kbps; a lower source keeps its bitrate.
MAX_KBPS = 256
# Not singers: the pack's label for "foreign song", and a karaoke maker.
NOT_SINGERS = {"nhac ngoai", "using along"}
# Under this ratio between the tracks' heard letters, the Music track is a guess: listed for a person.
SURE_VOICE = 1.5
# D87: French songs are skipped. Words French uses a lot and English doesn't, and the reverse.
FRENCH = set("le la les un une des et est je tu il elle nous vous ils pas ne que qui dans pour sur avec".split())
FRENCH |= set("mon ma mes ton tes son sa ses ce cette au aux du toi moi".split())
ENGLISH = set("the an and is are you i me my your to of in on it that for with be we he she not".split())


def from_name(stem: str) -> tuple[str, str | None]:
    """"00008 Anh Hãy Về Đi - Trường Vũ  Mai Thiên Vân" → ("Anh Hãy Về Đi", "Trường Vũ;Mai Thiên Vân"): the
    title, then the singers; two spaces part two singers; the pack's labels are no singer."""
    title, *rest = re.sub(r"^\d+\s+", "", stem).split(" - ")
    names = [name.strip() for part in rest for name in part.split("  ") if name.strip()]
    singers = [name for name in names if lrclib.plain(name) not in NOT_SINGERS]
    return title.strip(), ";".join(singers) or None


def codec_args(stream: dict) -> list[str]:
    """D87: AAC-LC, stereo, at most 256 kbps is copied (no second lossy encode); else AAC at the source's
    bitrate, at most 256 kbps, in stereo (5.1 DVD tracks too)."""
    kbps = stream["kbps"]
    aac_lc = stream["codec"] == "aac" and stream["profile"] == "LC"
    if aac_lc and stream["channels"] <= 2 and kbps and kbps <= MAX_KBPS:
        return ["-c:a", "copy"]
    return ["-c:a", "aac", "-b:a", f"{min(kbps or MAX_KBPS, MAX_KBPS)}k", "-ac", "2"]


def is_french(text: str) -> bool:
    lines = lyric_lines(text)
    if not lines or language(lines) == "vi":
        return False
    words = [key(word) for line in lines for word in line]
    return sum(w in FRENCH for w in words) > sum(w in ENGLISH for w in words)


def song_versions(song: dict, search=lrclib.search) -> dict:
    """song-library's LRCLIB versions; none by the singer (often a cover singer, or no name in the pack): every
    record of the title (Sam). French versions dropped: a song with only those has no lyrics."""
    found = lrclib.versions(song, "", search) if song["artist"] else {"own": [], "others": []}
    if not found["own"]:
        title = lrclib.short_title(song["title"])
        records = [
            r
            for r in search({"track_name": title})
            if lrclib.plain(title) in lrclib.plain(r.get("trackName") or "") and (r.get("plainLyrics") or "").strip()
        ]
        found = {"own": [lrclib.version(r) for r in records], "others": []}
    return {kind: [v for v in found[kind] if not is_french(v["text"])] for kind in found}


def streams(file: Path) -> tuple[float, list[dict]]:
    """The video's duration, and each audio track's codec, profile, channels, kbps (None if unknown), title."""
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "format=duration"]
        + ["-show_entries", "stream=codec_name,profile,channels,bit_rate:stream_tags", "-of", "json", str(file)],
        check=True,
        capture_output=True,
        encoding="utf-8",
    ).stdout
    found = json.loads(out)
    tracks = []
    for index, s in enumerate(found["streams"]):
        tags = {k.lower(): v for k, v in s.get("tags", {}).items()}
        bps = s.get("bit_rate") or tags.get("bps") or tags.get("bps-eng")
        kbps = round(int(bps) / 1000) if bps else None
        if kbps is None and s["codec_name"] == "aac":
            kbps = measured_kbps(file, index, float(found["format"]["duration"]))
        tracks.append(
            {
                "codec": s["codec_name"],
                "profile": s.get("profile"),
                "channels": s.get("channels", 2),
                "kbps": kbps,
                "title": tags.get("title", ""),
            }
        )
    return float(found["format"]["duration"]), tracks


def measured_kbps(file: Path, index: int, seconds: float) -> int:
    """Some AAC tracks name no bitrate: their size over their length."""
    data = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(file), "-map", f"0:a:{index}", "-c", "copy", "-f", "adts", "-"],
        check=True,
        capture_output=True,
    ).stdout
    return round(len(data) * 8 / seconds / 1000)


def track_audio(file: Path, index: int):
    """16 kHz mono float32, what the speech model takes."""
    import numpy as np

    import align

    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(file), "-map", f"0:a:{index}", "-ac", "1", "-ar", str(align.RATE)]
        + ["-f", "f32le", "-"],
        check=True,
        capture_output=True,
    ).stdout
    return np.frombuffer(raw, np.float32).copy()


def heard_share(file: Path, index: int) -> float:
    """The share of frames where the Vietnamese speech model hears a letter (over 50% sure): high with a voice,
    low without. On the 49 sample videos it picked the tagged Music track every time; English songs too."""
    import align

    log_probs, tokens = align.load_model("vi")
    best = log_probs(track_audio(file, index)).max(-1)
    return float(((best.indices != tokens.blank) & (best.values.exp() > 0.5)).float().mean())


def music_track(file: Path, tracks: list[dict]) -> tuple[int, str]:
    """The track with the voice, and how it was found: the "Music" tag, else the speech model. The pack's track
    order changes from video to video (Sam heard Vietnamese and English songs differ)."""
    titles = [t["title"].lower() for t in tracks]
    if "music" in titles:
        return titles.index("music"), "tagged Music"
    shares = [heard_share(file, index) for index in range(2)]
    pick = 0 if shares[0] >= shares[1] else 1
    sure = shares[pick] >= SURE_VOICE * shares[1 - pick]
    return pick, f"heard {shares[0]:.1%} vs {shares[1]:.1%}" + ("" if sure else ", unsure: listen")


def load_songs() -> list[dict]:
    if not SONGS_JSON.is_file():
        sys.exit("No library/songs.json yet: run the audio step first.")
    return json.loads(SONGS_JSON.read_text(encoding="utf-8"))


def audio_step(folder: Path) -> None:
    known = {song["id"]: song for song in load_songs()} if SONGS_JSON.is_file() else {}
    failed, unsure = [], []
    files = sorted(folder.glob("*.mkv"))
    for n, file in enumerate(files, 1):
        out = LIBRARY / file.stem
        if file.stem in known and all((out / f"{name}.m4a").is_file() for name in ("original", "instrumental")):
            continue
        print(f"== {n}/{len(files)} {file.stem}", flush=True)
        tmp = out / "tmp"
        shutil.rmtree(tmp, ignore_errors=True)
        tmp.mkdir(parents=True)
        try:
            seconds, tracks = streams(file)
            if len(tracks) != 2:
                raise ValueError(f"{len(tracks)} audio tracks, not 2")
            music, how = music_track(file, tracks)
            for name, index in (("original", music), ("instrumental", 1 - music)):
                subprocess.run(
                    ["ffmpeg", "-v", "error", "-y", "-i", str(file), "-map", f"0:a:{index}"]
                    + codec_args(tracks[index])
                    + ["-movflags", "+faststart", str(tmp / f"{name}.m4a")],
                    check=True,
                )
            for name in ("original", "instrumental"):
                (tmp / f"{name}.m4a").replace(out / f"{name}.m4a")
        # One bad video shouldn't stop a long run.
        except (subprocess.CalledProcessError, ValueError, KeyError) as error:
            failed.append(f"{file.name}: {error}")
            continue
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
        title, artist = from_name(file.stem)
        known[file.stem] = {
            "id": file.stem,
            "file": str(file),
            "title": title,
            "artist": artist,
            "duration_seconds": round(seconds),
            "music_track": music + 1,
            "music_how": how,
            "tracks": tracks,
        }
        # After each video, so a stopped run keeps what it did.
        SONGS_JSON.write_text(json.dumps(list(known.values()), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        if "unsure" in how:
            unsure.append(f"{file.name}: track {music + 1} has the voice? {how}")
        print(f"   track {music + 1} is the music ({how})", flush=True)
    for title, rows in (("Which track has the voice? Listen:", unsure), ("Failed:", failed)):
        if rows:
            print("\n".join([title, *rows]))


def separate_step() -> None:
    songs = load_songs()
    failed = []
    for n, song in enumerate(songs, 1):
        folder = LIBRARY / song["id"]
        if (folder / "vocals.m4a").is_file() or not (folder / "original.m4a").is_file():
            continue
        print(f"== {n}/{len(songs)} {song['id']}", flush=True)
        tmp = folder / "tmp"
        shutil.rmtree(tmp, ignore_errors=True)
        tmp.mkdir()
        try:
            # audio-separator reads with soundfile, which can't open .m4a.
            source = tmp / "original.wav"
            subprocess.run(
                ["ffmpeg", "-v", "error", "-y", "-i", str(folder / "original.m4a"), str(source)], check=True
            )
            subprocess.run(
                ["audio-separator", str(source), "-m", MODEL, "--mdxc_overlap", OVERLAP, "--single_stem", "Vocals"]
                + ["--model_file_dir", str(MODELS_DIR), "--output_dir", str(tmp)]
                + ["--output_format", "WAV", "--custom_output_names", json.dumps({"Vocals": "vocals"})],
                check=True,
            )
            subprocess.run(library.encode_command(tmp / "vocals.wav", tmp / "vocals.m4a"), check=True)
            (tmp / "vocals.m4a").replace(folder / "vocals.m4a")
        except (subprocess.CalledProcessError, FileNotFoundError) as error:
            failed.append(f"{song['id']}: {error}")
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
    print("\n".join(["Failed:", *failed]) if failed else "All songs separated.")


def lyrics_step(claude: bool) -> None:
    import bench
    import flow
    import lyrics_loop

    run_flow = flow.load(check_lyrics=False)
    songs = load_songs()
    person, failed, tokens = [], [], {"input": 0, "output": 0}
    for n, song in enumerate(songs, 1):
        folder = LIBRARY / song["id"]
        out, log = folder / "lyrics.txt", folder / "lyrics.json"
        if out.is_file() or not (folder / "vocals.m4a").is_file():
            continue
        # A lyrics.json means done, unless it waits for Claude and Claude is on now.
        if log.is_file() and not (claude and json.loads(log.read_text(encoding="utf-8"))["verdict"] == "claude off"):
            continue
        print(f"== {n}/{len(songs)} {song['id']}", flush=True)
        entry = {"dir": folder}
        audio = functools.cache(lambda stem, entry=entry: bench.audio(entry, stem))
        try:
            # Claude reads the singer's name; the pack often has none.
            shown = song | {"artist": song["artist"] or "unknown singer"}
            done = lyrics_loop.find(audio, song_versions(song), shown, run_flow, claude=claude)
        # One bad song shouldn't stop a long run (LRCLIB, ffmpeg, the GPU, the Claude CLI).
        except Exception as error:
            failed.append(f"{song['id']}: {error!r}")
            continue
        log.write_text(json.dumps(done, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        if done["verdict"] == "done":
            out.write_text(done["lyrics"], encoding="utf-8")
        else:
            person.append(f"{song['id']}: {done['verdict']}")
        for name in tokens:
            tokens[name] += done["tokens"].get(name, 0)
        print(f"   {done['verdict']}, {len(done['rounds'])} Claude rounds", flush=True)
    print(f"Claude tokens: {tokens['input']} in, {tokens['output']} out")
    if person:
        print("\n".join(["No lyrics.txt (claude off: run lyrics with Claude; else a person writes it):", *person]))
    if failed:
        print("\n".join(["Failed:", *failed]))


def align_step() -> None:
    import bench
    import flow

    # The lyrics step checked the lyrics against the singing (D83).
    run_flow = flow.load(check_lyrics=False)
    songs = load_songs()
    failed, counts = [], {}
    for n, song in enumerate(songs, 1):
        folder = LIBRARY / song["id"]
        lyrics, status = folder / "lyrics.txt", folder / "status.json"
        if lyrics.is_file() and not (status.is_file() and status.stat().st_mtime >= lyrics.stat().st_mtime):
            print(f"== {n}/{len(songs)} {song['id']}", flush=True)
            entry = {"dir": folder}
            lines = bench.lyrics(entry)
            try:
                done = run_flow(lambda stem, entry=entry: bench.audio(entry, stem), lines)
                karaoke = library.to_karaoke(lines, done["lines"])
            except Exception as error:  # one bad song shouldn't stop a long run
                failed.append(f"{song['id']}: {error!r}")
                continue
            (folder / "karaoke.json").write_text(json.dumps(karaoke, ensure_ascii=False) + "\n", encoding="utf-8")
            text = json.dumps(library.to_status(done, lines), ensure_ascii=False, indent=2) + "\n"
            status.write_text(text, encoding="utf-8")
        if status.is_file():
            found = json.loads(status.read_text(encoding="utf-8"))
            counts[found["status"]] = counts.get(found["status"], 0) + 1
            for line in found["check"]:
                print(f"check  {song['id']}: line {line['line']}, {line['text']}")
    print(", ".join(f"{name}: {count}" for name, count in counts.items()) or "No song aligned.")
    if failed:
        print("\n".join(["Failed:", *failed]))


if __name__ == "__main__":
    # UTF-8 for Vietnamese file names on Windows, here and in audio-separator (as in song-library).
    os.environ["PYTHONUTF8"] = "1"
    sys.stdout.reconfigure(encoding="utf-8")
    match sys.argv[1:]:
        case ["audio", folder]:
            audio_step(Path(folder))
        case ["separate"]:
            separate_step()
        case ["lyrics"]:
            lyrics_step(claude=True)
        case ["lyrics", "--no-claude"]:
            lyrics_step(claude=False)
        case ["align"]:
            align_step()
        case _:
            sys.exit(__doc__)
