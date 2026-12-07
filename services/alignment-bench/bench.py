"""The alignment bench (D84): run a solution on the library's songs, then score every run the same way.

  lyrics [song filter]              checks the lyrics against what the model hears (check.py)
  run <solution> [song filter]      results/<solution>/<song>.json (skips songs done with these lyrics)
  score                             the results table, one row per solution
  songs <solution>                  one row per song, worst first
  lines <solution> <song filter>    line by line: the reference time against the solution's

A solution is solutions/<name>.py with load() → align(stems, lines) → one Timing per lyrics word, or
(timings, confidences) with a 0–1 confidence per word; stems("vocals" | "original") gives that file as
16 kHz mono.
"""

import importlib
import json
import os
import subprocess
import sys
import time
from pathlib import Path

import numpy as np

from check import compare, heard_words
from score import is_lost, parse_lrc, reference_starts, score_song, summary, voiced_frames
from solutions import ctc
from text import lyric_lines, regroup

HERE = Path(__file__).parent
LIBRARY = HERE.parent / "song-library" / "library"
RESULTS = HERE / "results"
# Per song: the reference read from the .flac and the voiced frames, so a score needs no audio.
CACHE = HERE / "cache"
RATE = 16000
# References made for another recording: their times drift against the singing, so no offset fits.
# Checked against what the model hears (bench.py lyrics, heard words with times).
BAD_REFERENCES = {
    "11 - Hơn Cả Yêu": "no repeated intro: “Rằng anh yêu em” is heard at 33.8 s, the reference says 18.0",
    "19 - Anh Ơi Ở Lại": "drifts from 2.4 s early to 5.8 s late: “Lau mi đi” is heard at 269.2 s, not 263.5",
}


def songs(match: str = "") -> list[dict]:
    """The library's songs that have vocals and lyrics (song-library, D83)."""
    every = json.loads((LIBRARY / "songs.json").read_text(encoding="utf-8"))
    return [
        song
        for song in every
        if match in song["id"]
        and (LIBRARY / song["id"] / "vocals.m4a").is_file()
        and (LIBRARY / song["id"] / "lyrics.txt").is_file()
    ]


def lyrics(song: dict) -> list[list[str]]:
    return lyric_lines((LIBRARY / song["id"] / "lyrics.txt").read_text(encoding="utf-8"))


def audio(song: dict, stem: str = "vocals") -> np.ndarray:
    """16 kHz mono float32, what every model here takes."""
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(LIBRARY / song["id"] / f"{stem}.m4a")]
        + ["-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"],
        check=True,
        capture_output=True,
    ).stdout
    return np.frombuffer(raw, np.float32).copy()


def reference(song: dict) -> list[tuple[float, list[str]]]:
    if song["id"] in BAD_REFERENCES:
        return []
    cached = CACHE / f"{song['id']}.lrc"
    if not cached.is_file():
        out = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format_tags", "-of", "json", song["file"]],
            check=True,
            capture_output=True,
            encoding="utf-8",
        ).stdout
        tags = {k.lower(): v for k, v in json.loads(out)["format"].get("tags", {}).items()}
        CACHE.mkdir(exist_ok=True)
        cached.write_text(tags.get("syncedlyrics", ""), encoding="utf-8")
    return parse_lrc(cached.read_text(encoding="utf-8"))


def voiced(song: dict) -> np.ndarray:
    cached = CACHE / f"{song['id']}.voiced.npy"
    if not cached.is_file():
        CACHE.mkdir(exist_ok=True)
        np.save(cached, voiced_frames(audio(song), RATE))
    return np.load(cached)


def check_song(song: dict, model) -> dict:
    """check.compare for one song: the model's transcript against its own placing of the lyrics."""
    log_probs, vocab = model
    emission = log_probs(audio(song))
    tokens = {i: letter for letter, i in vocab.items()}
    heard = heard_words(emission.argmax(-1).tolist(), tokens, vocab["<pad>"], ctc.FRAME / RATE)
    lines = lyrics(song)
    timings = regroup(ctc.viterbi(emission, [w for line in lines for w in line], vocab)[0], lines)
    return compare(lines, timings, heard) | {"timings": timings}


def lyrics_command(match: str) -> None:
    chosen = songs(match)
    model = ctc.load_model()
    if len(chosen) == 1:
        result = check_song(chosen[0], model)
        for line, alike, line_timings in zip(lyrics(chosen[0]), result["lines"], result["timings"]):
            start = next((f"{t[0]:6.1f}" for t in line_timings if t), "     –")
            print(f"{start}  {alike:4.0%}  {' '.join(line)}")
        for start, words in result["extra"]:
            print(f"heard at {start:.1f} s, in no lyrics line: {words}")
        return
    rows = []
    for song in chosen:
        result = check_song(song, model)
        alike = result["lines"]
        rows.append([song["id"][:40], sum(alike) / (len(alike) or 1), sum(a < 0.5 for a in alike)])
        rows[-1].append(len(result["extra"]))
    rows.sort(key=lambda row: row[1])
    print(table(["song", "lines alike", "lines <50%", "extra runs"], rows))


def stale(name: str, song: dict) -> bool:
    """No result yet, or one made from other lyrics."""
    file = RESULTS / name / f"{song['id']}.json"
    if not file.is_file():
        return True
    done = json.loads(file.read_text(encoding="utf-8"))["lines"]
    return [[w["word"] for w in line] for line in done] != lyrics(song)


def run(name: str, match: str) -> None:
    align = importlib.import_module(f"solutions.{name}").load()
    todo = [song for song in songs(match) if stale(name, song)]
    for n, song in enumerate(todo, 1):
        print(f"== {n}/{len(todo)} {song['id']}", flush=True)
        lines = lyrics(song)
        start = time.monotonic()
        timings = align(lambda stem: audio(song, stem), lines)
        seconds = round(time.monotonic() - start, 1)
        timings, sure = timings if isinstance(timings, tuple) else (timings, None)
        result: dict = {"seconds": seconds, "lines": []}
        for n, (line, line_timings) in enumerate(zip(lines, timings, strict=True)):
            result["lines"].append(
                [
                    {"word": word, "start": t and round(t[0], 3), "end": t and round(t[1], 3)}
                    for word, t in zip(line, line_timings, strict=True)
                ]
            )
            if sure:
                for word, value in zip(result["lines"][-1], sure[n], strict=True):
                    word["sure"] = value and round(value, 3)
        out = RESULTS / name / f"{song['id']}.json"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(json.dumps(result, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"   {seconds} s", flush=True)


def load_result(name: str, song: dict) -> tuple[list[list[str]], list[list], float, list | None] | None:
    """lines, timings, seconds, and the confidences if the solution gives them."""
    file = RESULTS / name / f"{song['id']}.json"
    if stale(name, song):
        return None
    result = json.loads(file.read_text(encoding="utf-8"))
    timings = [
        [None if w["start"] is None else (w["start"], w["end"]) for w in line]
        for line in result["lines"]
    ]
    has_sure = "sure" in result["lines"][0][0]
    sure = [[w["sure"] for w in line] for line in result["lines"]] if has_sure else None
    return lyrics(song), timings, result["seconds"], sure


def scored(name: str) -> list[tuple[dict, dict]]:
    """(song, score_song) for every song the solution has run on."""
    rows = []
    for song in songs():
        if loaded := load_result(name, song):
            lines, timings, seconds, sure = loaded
            score = score_song(reference(song), lines, timings, voiced(song), sure)
            rows.append((song, score | {"seconds": seconds}))
    return rows


# Columns in seconds; the other numbers are shares (%) or counts.
SECONDS = {"median", "p90", "offset", "s/song"}


def fmt(column: str, value: object) -> str:
    if value is None:
        return "–"
    if column in SECONDS:
        return f"{value:.2f}"
    return f"{value:.0%}" if isinstance(value, float) else str(value)


def table(header: list[str], rows: list[list[object]]) -> str:
    return "\n".join(
        ["| " + " | ".join(header) + " |", "|" + "---|" * len(header)]
        + ["| " + " | ".join(fmt(c, v) for c, v in zip(header, row)) + " |" for row in rows]
    )


def score_command() -> None:
    names = sorted(p.name for p in RESULTS.iterdir() if p.is_dir()) if RESULTS.is_dir() else []
    columns = ["songs", "lines", "hit@0.3", "hit@0.5", "hit@1.0", "lost", "clean songs", "last line"]
    columns += ["median", "p90", "offset", "big offsets", "untimed", "pileup", "silent"]
    columns += ["auto-OK", "false OK", "lines to check"]
    rows = []
    for name in names:
        scores = [score for _, score in scored(name)]
        row = summary(scores)
        seconds = sum(score["seconds"] for score in scores) / (len(scores) or 1)
        rows.append([name, *[row[c] for c in columns], seconds])
    print(table(["solution", *columns, "s/song"], rows))


def songs_command(name: str) -> None:
    rows = []
    for song, score in scored(name):
        errors = score["errors"]
        hits = sum(e is not None and abs(e) <= 0.5 for e in errors)
        lost = sum(is_lost(e) for e in errors)
        last = "–" if not errors else ("ok" if not is_lost(errors[-1]) else "LOST")
        rows.append([song["id"][:40], len(errors), hits / (len(errors) or 1), lost, last])
        rows[-1] += [score["untimed"], score["pileup"], score["silent"]]
    rows.sort(key=lambda row: (-row[3], row[2]))
    print(table(["song", "lines", "hit@0.5", "lost", "last line", "untimed", "pileup", "silent"], rows))


def lines_command(name: str, match: str) -> None:
    song = songs(match)[0]
    lines, timings, _, _ = load_result(name, song)
    flat = [t for line in timings for t in line]
    words = [w for line in lines for w in line]
    starts = dict((index, start) for start, index in reference_starts(reference(song), lines))
    # As the score does: each song's errors after its median offset.
    offset = score_song(reference(song), lines, timings, voiced(song))["offset"]
    print(f"offset {offset:+.2f} s, left out of the errors below")
    index = 0
    for line, line_timings in zip(lines, timings):
        first = line_timings[0]
        got = "  –  " if first is None else f"{first[0]:6.2f}"
        ref = starts.get(index)
        error = "" if ref is None or first is None else f"{first[0] - ref - offset:+6.2f}"
        ref_text = "" if ref is None else f"{ref:6.2f}"
        untimed = sum(t is None for t in line_timings)
        print(f"{ref_text:>7} {got:>7} {error:>7}  {' '.join(line)[:60]}{f'  [{untimed} untimed]' if untimed else ''}")
        index += len(line)
    assert index == len(flat) == len(words)


if __name__ == "__main__":
    os.environ["PYTHONUTF8"] = "1"
    sys.stdout.reconfigure(encoding="utf-8")
    match sys.argv[1:]:
        case ["lyrics", *rest]:
            lyrics_command(rest[0] if rest else "")
        case ["run", name, *rest]:
            run(name, rest[0] if rest else "")
        case ["score"]:
            score_command()
        case ["songs", name]:
            songs_command(name)
        case ["lines", name, song_match]:
            lines_command(name, song_match)
        case _:
            sys.exit(__doc__)
