"""The alignment bench: runs the flow (flow.py) on the test songs and scores it (docs/benches/alignment/evaluation.md). The
songs: the library's (Vietnamese, song-library) and JamendoLyrics' English ones (jamendo.py).

  report [song filter]             each song's status as the whole flow gives it: step 2 on its lyrics, step 5
                                   on its last run (lyrics, check, ok), then the lyrics errors
  emissions <vi|en> [song filter]  fills the model's emission cache for both stems (align.py)
  run [song filter]                steps 3 to 5 → results/<song>.json (skips songs done with these lyrics)
  score                            the results table, one column per language
  songs                            one row per song, worst first
  lines <song filter>              line by line: the reference time against the flow's

A song filter is a regular expression on the song's name: its id (the ISRC for the library) and title.
"""

import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path

import numpy as np

import align
import flow
import lyrics_check
from jamendo import JAMENDO
from score import is_lost, parse_lrc, reference_starts, score_song, summary
from text import lyric_lines
from verify import lines_to_check

HERE = Path(__file__).parent
LIBRARY = HERE.parent / "song-library" / "library"
RESULTS = HERE / "results"
# Per song: the reference read from the .flac and the voiced frames, so a score needs no audio.
CACHE = HERE / "cache"
# References made for another recording: their times drift against the singing, so no offset fits.
# Checked against what the model hears (bench.py report, heard words with times).
BAD_REFERENCES = {
    # 11 - Hơn Cả Yêu
    "HKK972213796": "no repeated intro: “Rằng anh yêu em” is heard at 33.8 s, the reference says 18.0",
    # 19 - Anh Ơi Ở Lại
    "FR59R1907567": "drifts from 2.4 s early to 5.8 s late: “Lau mi đi” is heard at 269.2 s, not 263.5",
}

# Songs whose lyrics.txt is wrong (bench.py report, the heard words with times): left out of the timing
# scores, kept as real cases for the lyrics check (with the tags of the songs fixed by hand, docs/benches/alignment/evaluation.md).
BAD_LYRICS = {
    # 11 - Hơn Cả Yêu
    "HKK972213796": "the intro “Em hay hỏi anh” is sung about 6 times (3 to 31 s), the lyrics have it once",
    # 19 - Anh Ơi Ở Lại
    "FR59R1907567": "another version's lyrics: “Em ơi em ở lại … với anh”, sung: “anh ơi anh ở lại … với em”",
    # 38 - Qua Cơn Mê
    "USJ3V1129006": "the last 3 lines are sung twice (from 288 s), the lyrics have them once",
    # 54 - Tình Thôi Xót Xa
    "USJ3V1230176": "from 2:10 the singer sings verses the lyrics lack; the lyrics repeat the first half",
    # 60 - Nếu Như Anh Đến
    "VNR011038772": "another song's lyrics: “Ngày nắng vàng”, sung: “Làn tóc rối bờ môi khô”",
    # 74 - Lâu Đài Tình Ái
    "VNR011038646": "lines sorted A to Z, repeats gone (as 01 and 40 were)",
    # 67 - Hoang Mang
    "VNA2C2200211": "the sung intro (0:10–0:44, “em yêu em có biết rằng anh đã yêu em”) is missing",
}


def name(song: dict) -> str:
    """The id and the title: a library song's id is its ISRC."""
    return f"{song['id']} {song['title']}" if song.get("title") else song["id"]


def songs(match: str = "") -> list[dict]:
    """The test songs that have vocals and lyrics: id, dir, language. match: a regular expression."""
    library = json.loads((LIBRARY / "songs.json").read_text(encoding="utf-8"))
    every = [song | {"dir": LIBRARY / song["id"], "language": "vi"} for song in library]
    if JAMENDO.is_dir():
        every += [{"id": d.name, "dir": d, "language": "en"} for d in sorted(JAMENDO.iterdir())]
    return [
        song
        for song in every
        if re.search(match, name(song))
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
        + ["-ac", "1", "-ar", str(align.RATE), "-f", "f32le", "-"],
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
        np.save(cached, align.voiced_frames(audio(song)))
    return np.load(cached)


def report_command(match: str) -> None:
    """bench.py run skips step 2 (it scores the alignment on any lyrics), so its results alone can show a song
    with wrong lyrics as ok: here the status the flow would give. Claude is asked only when no answer is cached."""
    rows, errors = [], []
    for song in songs(match):
        lines = lyrics(song)
        reports = lyrics_check.check(lambda stem: audio(song, stem), lines, song["language"])
        loaded = load_result(song)
        to_check = None if loaded is None else lines_to_check(loaded[1], loaded[3])
        status = "lyrics" if reports else "no run" if to_check is None else "check" if to_check else "ok"
        rows.append([name(song)[:40], status, len(reports), "–" if to_check is None else len(to_check)])
        print(f"{name(song)}: {status}", flush=True)
        for report in reports:
            text = "" if report["line"] is None else f"  {' '.join(lines[report['line']])}"
            errors.append(f"{name(song)[:40]}  {report['start']:7.1f} s  {report['why']}{text}")
    print()
    print(table(["song", "status", "lyrics errors", "lines to check"], rows))
    print(", ".join(f"{s}: {sum(r[1] == s for r in rows)}" for s in ("ok", "check", "lyrics", "no run")))
    print("\n".join(["", *errors]))


def stale(song: dict) -> bool:
    """No result yet, or one made from other lyrics."""
    file = RESULTS / f"{song['id']}.json"
    if not file.is_file():
        return True
    done = json.loads(file.read_text(encoding="utf-8"))["lines"]
    return [[w["word"] for w in line] for line in done] != lyrics(song)


def run(match: str) -> None:
    run_flow = flow.load(check_lyrics=False)
    todo = [song for song in songs(match) if stale(song)]
    for n, song in enumerate(todo, 1):
        print(f"== {n}/{len(todo)} {song['id']}", flush=True)
        lines = lyrics(song)
        start = time.monotonic()
        done = run_flow(lambda stem: audio(song, stem), lines)
        seconds = round(time.monotonic() - start, 1)
        result: dict = {"seconds": seconds, "lines": []}
        for line, timings, sure in zip(lines, done["lines"], done["sure"], strict=True):
            result["lines"].append(
                [
                    {"word": w, "start": round(t[0], 3), "end": round(t[1], 3), "sure": s and round(s, 3)}
                    for w, t, s in zip(line, timings, sure, strict=True)
                ]
            )
        RESULTS.mkdir(exist_ok=True)
        (RESULTS / f"{song['id']}.json").write_text(json.dumps(result, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"   {seconds} s", flush=True)


def load_result(song: dict) -> tuple[list[list[str]], list[list], float, list] | None:
    """lines, timings, seconds and confidences of the flow's last run on the song."""
    if stale(song):
        return None
    result = json.loads((RESULTS / f"{song['id']}.json").read_text(encoding="utf-8"))
    timings = [[(w["start"], w["end"]) for w in line] for line in result["lines"]]
    sure = [[w["sure"] for w in line] for line in result["lines"]]
    return lyrics(song), timings, result["seconds"], sure


def scored() -> list[tuple[dict, dict]]:
    """(song, score_song) for every song the flow has run on, but those with BAD_LYRICS."""
    rows = []
    for song in songs():
        if song["id"] in BAD_LYRICS:
            continue
        if loaded := load_result(song):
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


def score_command() -> None:
    """One column per language; the word columns need word truth (English)."""
    measures = ["songs", "lines", "hit@0.3", "hit@0.5", "hit@1.0", "lost", "clean songs", "last line"]
    measures += ["median", "p90", "offset", "big offsets", "untimed", "pileup", "silent"]
    measures += ["auto-OK", "false OK", "lines to check", "AAE", "PCO", "word p90", "s/song"]
    columns = {}
    for language in ("vi", "en"):
        scores = [score for song, score in scored() if song["language"] == language]
        if scores:
            columns[language] = summary(scores) | {"s/song": sum(s["seconds"] for s in scores) / len(scores)}
    rows = [[m, *[fmt(m, column[m]) for column in columns.values()]] for m in measures]
    print(table(["", *columns], rows))


def songs_command() -> None:
    rows = []
    for song, score in scored():
        errors = score["errors"]
        hits = sum(e is not None and abs(e) <= 0.5 for e in errors)
        lost = sum(is_lost(e) for e in errors)
        last = "–" if not errors else ("ok" if not is_lost(errors[-1]) else "LOST")
        rows.append([name(song)[:40], len(errors), hits / (len(errors) or 1), lost, last])
        rows[-1] += [score["untimed"], score["pileup"], score["silent"]]
    rows.sort(key=lambda row: (-row[3], row[2]))
    print(table(["song", "lines", "hit@0.5", "lost", "last line", "untimed", "pileup", "silent"], rows))


def lines_command(match: str) -> None:
    song = songs(match)[0]
    lines, timings, _, _ = load_result(song)
    if truth(song):
        print("word truth: AAE and PCO in the score table")
    starts = dict((index, start) for start, index in reference_starts(reference(song), lines))
    # As the score does: each song's errors after its median offset.
    offset = score_song(reference(song), lines, timings, voiced(song))["offset"]
    print(f"offset {offset:+.2f} s, left out of the errors below")
    index = 0
    for line, line_timings in zip(lines, timings):
        first = line_timings[0]
        ref = starts.get(index)
        error = "" if ref is None else f"{first[0] - ref - offset:+6.2f}"
        ref_text = "" if ref is None else f"{ref:6.2f}"
        print(f"{ref_text:>7} {first[0]:7.2f} {error:>7}  {' '.join(line)[:60]}")
        index += len(line)


if __name__ == "__main__":
    os.environ["PYTHONUTF8"] = "1"
    sys.stdout.reconfigure(encoding="utf-8")
    match sys.argv[1:]:
        case ["report", *rest]:
            report_command(rest[0] if rest else "")
        case ["emissions", model, *rest]:
            log_probs, _ = align.load_model(model)
            for song in songs(rest[0] if rest else ""):
                for stem in align.STEMS:
                    log_probs(audio(song, stem))
                print(song["id"], flush=True)
        case ["run", *rest]:
            run(rest[0] if rest else "")
        case ["score"]:
            score_command()
        case ["songs"]:
            songs_command()
        case ["lines", song_match]:
            lines_command(song_match)
        case _:
            sys.exit(__doc__)
