"""The alignment bench (D84): run a solution on the test songs, then score every run the same way. The
songs: the library's (Vietnamese, song-library, D83) and JamendoLyrics' English ones (jamendo.py).

  lyrics [song filter]              checks the lyrics against what the model hears (check.py)
  emissions <model> [song filter]   fills the model's emission cache for both stems (solutions/ctc.py)
  run <solution> [song filter]      results/<solution>/<song>.json (skips songs done with these lyrics)
  score [solution ...]              the results table, one row per solution; with names, only those
                                    on the songs all of them ran
  songs <solution>                  one row per song, worst first
  lines <solution> <song filter>    line by line: the reference time against the solution's

A song filter is a regular expression on the song id.

A solution is solutions/<name>.py with load() → align(stems, lines) → one Timing per lyrics word, or
(timings, confidences) with a 0–1 confidence per word; stems("vocals" | "original") gives that file as
16 kHz mono.
"""

import importlib
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path

import numpy as np

from check import compare, heard_words
from jamendo import JAMENDO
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

# Songs whose lyrics.txt is wrong (bench.py lyrics, the heard words with times): left out of the timing
# scores, kept as real cases for the lyrics check (with the tags of the songs fixed by hand, README).
BAD_LYRICS = {
    "11 - Hơn Cả Yêu": "the intro “Em hay hỏi anh” is sung about 6 times (3 to 31 s), the lyrics have it once",
    "19 - Anh Ơi Ở Lại": "another version's lyrics: “Em ơi em ở lại … với anh”, sung: “anh ơi anh ở lại … với em”",
    "38 - Qua Cơn Mê": "the last 3 lines are sung twice (from 288 s), the lyrics have them once",
    "54 - Tình Thôi Xót Xa": "from 2:10 the singer sings verses the lyrics lack; the lyrics repeat the first half",
    "60 - Nếu Như Anh Đến": "another song's lyrics: “Ngày nắng vàng”, sung: “Làn tóc rối bờ môi khô”",
    "74 - Lâu Đài Tình Ái": "lines sorted A to Z, repeats gone (as 01 and 40 were)",
    "67 - Hoang Mang": "the sung intro (0:10–0:44, “em yêu em có biết rằng anh đã yêu em”) is missing",
}


def songs(match: str = "") -> list[dict]:
    """The test songs that have vocals and lyrics: id, dir, language. match: a regular expression."""
    library = json.loads((LIBRARY / "songs.json").read_text(encoding="utf-8"))
    every = [song | {"dir": LIBRARY / song["id"], "language": "vi"} for song in library]
    if JAMENDO.is_dir():
        every += [{"id": d.name, "dir": d, "language": "en"} for d in sorted(JAMENDO.iterdir())]
    return [
        song
        for song in every
        if re.search(match, song["id"])
        and (song["dir"] / "vocals.m4a").is_file()
        and (song["dir"] / "lyrics.txt").is_file()
    ]


def lyrics(song: dict) -> list[list[str]]:
    return lyric_lines((song["dir"] / "lyrics.txt").read_text(encoding="utf-8"))


def truth(song: dict) -> list[tuple[float, float]] | None:
    """Every lyrics word's (start, end), for the songs timed word by word (JamendoLyrics)."""
    file = song["dir"] / "words.csv"
    if not file.is_file():
        return None
    rows = [row.split(",") for row in file.read_text(encoding="utf-8").splitlines()[1:]]
    return [(float(row[0]), float(row[1])) for row in rows]


def audio(song: dict, stem: str = "vocals") -> np.ndarray:
    """16 kHz mono float32, what every model here takes."""
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(song["dir"] / f"{stem}.m4a")]
        + ["-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"],
        check=True,
        capture_output=True,
    ).stdout
    return np.frombuffer(raw, np.float32).copy()


def tags(song: dict) -> dict[str, str]:
    """The song's .flac tags, lowercase names, cached on the first read: the music folder moves (another
    program fills it). {} if the file is gone and nothing is cached."""
    cached = CACHE / f"{song['id']}.tags.json"
    if not cached.is_file():
        if not Path(song["file"]).is_file():
            return {}
        out = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format_tags", "-of", "json", song["file"]],
            check=True,
            capture_output=True,
            encoding="utf-8",
        ).stdout
        found = {k.lower(): v for k, v in json.loads(out)["format"].get("tags", {}).items()}
        CACHE.mkdir(exist_ok=True)
        cached.write_text(json.dumps(found, ensure_ascii=False), encoding="utf-8")
    return json.loads(cached.read_text(encoding="utf-8"))


def reference(song: dict) -> list[tuple[float, list[str]]]:
    """(start, words) per line: from the word times if the song has them, else the SYNCEDLYRICS tag."""
    if words := truth(song):
        starts, index = [], 0
        for line in lyrics(song):
            starts.append((words[index][0], line))
            index += len(line)
        return starts
    if song["id"] in BAD_REFERENCES:
        return []
    cached = CACHE / f"{song['id']}.lrc"
    if not cached.is_file():
        CACHE.mkdir(exist_ok=True)
        cached.write_text(tags(song).get("syncedlyrics", ""), encoding="utf-8")
    return parse_lrc(cached.read_text(encoding="utf-8"))


def voiced(song: dict) -> np.ndarray:
    cached = CACHE / f"{song['id']}.voiced.npy"
    if not cached.is_file():
        CACHE.mkdir(exist_ok=True)
        np.save(cached, voiced_frames(audio(song), RATE))
    return np.load(cached)


def check_song(song: dict, model) -> dict:
    """check.compare for one song: the model's transcript against its own placing of the lyrics."""
    log_probs, tokens = model
    emission = log_probs(audio(song))
    names = {i: letter for letter, i in tokens.letters.items()} | {tokens.separator: "|"}
    heard = heard_words(emission.argmax(-1).tolist(), names, tokens.blank, ctc.FRAME / RATE)
    lines = lyrics(song)
    timings = regroup(ctc.viterbi(emission, [w for line in lines for w in line], tokens)[0], lines)
    return compare(lines, timings, heard) | {"timings": timings}


def lyrics_command(match: str) -> None:
    chosen = songs(match)
    model = ctc.load_model()
    if len(chosen) == 1:
        result = check_song(chosen[0], model)
        for line, alike, line_timings in zip(lyrics(chosen[0]), result["lines"], result["timings"]):
            start = next((f"{t[0]:6.1f}" for t in line_timings if t), "     –")
            print(f"{start}  {alike:4.0%}  {' '.join(line)}")
        for start, _, words in result["extra"]:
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
    """(song, score_song) for every song the solution has run on, but those with BAD_LYRICS."""
    rows = []
    for song in songs():
        if song["id"] in BAD_LYRICS:
            continue
        if loaded := load_result(name, song):
            lines, timings, seconds, sure = loaded
            score = score_song(reference(song), lines, timings, voiced(song), sure, truth(song))
            rows.append((song, score | {"seconds": seconds}))
    return rows


# Columns in seconds; the other numbers are shares (%) or counts.
SECONDS = {"median", "p90", "offset", "s/song", "AAE", "word p90"}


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


def score_command(chosen: list[str]) -> None:
    """One table per language; English adds the word metrics. chosen: only these solutions, on only the
    songs all of them ran (a slow solution runs on part of the songs)."""
    names = sorted(p.name for p in RESULTS.iterdir() if p.is_dir()) if RESULTS.is_dir() else []
    names = [name for name in names if name in chosen] if chosen else names
    columns = ["songs", "lines", "hit@0.3", "hit@0.5", "hit@1.0", "lost", "clean songs", "last line"]
    columns += ["median", "p90", "offset", "big offsets", "untimed", "pileup", "silent"]
    columns += ["auto-OK", "false OK", "lines to check"]
    by_name = {name: scored(name) for name in names}
    if chosen:
        common = set.intersection(*({song["id"] for song, _ in rows} for rows in by_name.values()))
        by_name = {name: [(song, sc) for song, sc in rows if song["id"] in common] for name, rows in by_name.items()}
    for language, extra in [("vi", []), ("en", ["AAE", "PCO", "word p90"])]:
        rows = []
        for name in names:
            scores = [score for song, score in by_name[name] if song["language"] == language]
            if scores:
                row = summary(scores)
                seconds = sum(score["seconds"] for score in scores) / len(scores)
                rows.append([name, *[row[c] for c in extra + columns], seconds])
        if rows:
            print(f"\n{language}\n")
            print(table(["solution", *extra, *columns, "s/song"], rows))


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
    if truth(song):
        print("word truth: AAE and PCO in the score table")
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
        case ["emissions", model, *rest]:
            log_probs, _ = ctc.load_model(model)
            for song in songs(rest[0] if rest else ""):
                for stem in ("vocals", "original"):
                    log_probs(audio(song, stem))
                print(song["id"], flush=True)
        case ["run", name, *rest]:
            run(name, rest[0] if rest else "")
        case ["score", *chosen]:
            score_command(chosen)
        case ["songs", name]:
            songs_command(name)
        case ["lines", name, song_match]:
            lines_command(name, song_match)
        case _:
            sys.exit(__doc__)
