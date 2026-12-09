"""Does the lyrics check (step 2, lyrics_check.py) find bad lyrics, and where? (docs/benches/alignment/evaluation.md)

  python lyrics_eval.py <code|claude> [song filter] [every n-th song]

code: the check without Claude (free, for trying a rule); claude: the whole check, as the flow runs it.
Every song with right lyrics is checked as it is (a report there is a false alarm), then once per kind of
mistake in corrupt.py. Real cases too: the songs with BAD_LYRICS, and the tags of the songs fixed by hand.
A report finds the mistake when it names one of the wrong lines, or when its time overlaps the singing
whose lines are missing (± 2 s).
"""

import random
import sys
from collections import Counter

import bench
import lyrics_check
from corrupt import KINDS, corrupt
from text import lyric_lines

SLACK = 2.0
# The songs fixed by hand (docs/benches/alignment/evaluation.md): their tag still has the bad lyrics.
FIXED = {
    # 01 - Viết Tình Ca
    "QZFYX1902160": "lines sorted A to Z",
    # 40 - Hái Hoa Rừng Cho Em
    "QMBZ91958587": "lines sorted A to Z",
    # 09 - Vầng Trăng Khóc
    "PL66V2213214": "the second round missing",
    # 44 - Chuyện Tình Không Dĩ Vãng
    "QMBZ91913873": "the last line cut short",
    # 65 - Ước Gì
    "FR2X42071945": "3 lines nobody sings",
}
_audio: dict = {}


def audio_of(song: dict):
    """The song's stems, decoded once for all its lyrics versions."""
    if _audio.get("id") != song["id"]:
        _audio.clear()
        _audio["id"] = song["id"]

    def audio(stem: str):
        if stem not in _audio:
            _audio[stem] = bench.audio(song, stem)
        return _audio[stem]

    return audio


CHECKERS = {
    "code": lambda song, lines: lyrics_check.check(audio_of(song), lines, song["language"], ask_claude=False),
    "claude": lambda song, lines: lyrics_check.check(audio_of(song), lines, song["language"]),
}


def tag_lyrics(song: dict) -> list[list[str]]:
    return lyric_lines(bench.tags(song).get("lyrics", ""))


def sung_time(song: dict, first: int, end: int) -> tuple[float, float]:
    """When the right lyrics' lines first..end-1 are sung: the word truth if the song has it, else the
    flow's times (98 % of lines within 0.5 s)."""
    if words := bench.truth(song):
        lines = bench.lyrics(song)
        a, b = sum(len(line) for line in lines[:first]), sum(len(line) for line in lines[:end])
        return words[a][0], words[b - 1][1]
    loaded = bench.load_result(song)
    if loaded is None:
        sys.exit(f"python bench.py run on {song['id']} first")
    timed = [t for line in loaded[1][first:end] for t in line]
    return timed[0][0], timed[-1][1]


def finds(reports: list[dict], truth: dict, missing_time: tuple[float, float] | None) -> bool:
    for report in reports:
        if report["line"] is not None and report["line"] in truth["lines"]:
            return True
        if missing_time and report["start"] < missing_time[1] + SLACK and report["end"] > missing_time[0] - SLACK:
            return True
    return False


def main(name: str, match: str, every: int = 1) -> None:
    """every: check only every n-th song with right lyrics (a slow checker); the real cases all."""
    check = CHECKERS[name]
    chosen = bench.songs(match)
    good = [song for song in chosen if song["id"] not in bench.BAD_LYRICS]
    picked = good[::every]
    rows: Counter = Counter()
    for song in picked:
        language, lines = song["language"], bench.lyrics(song)
        reports = check(song, lines)
        rows[language, "right lyrics", "cases"] += 1
        rows[language, "right lyrics", "reported"] += bool(reports)
        rows[language, "right lyrics", "reports"] += len(reports)
        # Another song of the same language, for the wrong words and lines.
        same = [g for g in good if g["language"] == language]
        other = bench.lyrics(same[(same.index(song) + 1) % len(same)])
        rng = random.Random(song["id"])
        for kind in KINDS:
            made = corrupt(lines, kind, rng, other)
            if made is None:
                continue
            bad, truth = made
            missing = sung_time(song, *truth["missing"]) if truth["missing"] else None
            reports = check(song, bad)
            rows[language, kind, "cases"] += 1
            rows[language, kind, "reported"] += bool(reports)
            rows[language, kind, "found"] += finds(reports, truth, missing)
        print(song["id"], flush=True)
    real = [(s, bench.lyrics(s), why) for s in chosen if (why := bench.BAD_LYRICS.get(s["id"]))]
    for song in chosen:
        if why := FIXED.get(song["id"]):
            if lines := tag_lyrics(song):
                real.append((song, lines, why))
            else:
                print(f"real: {song['id']}: its .flac is gone and its tags were never read, skipped")
    for song, lines, why in real:
        reports = check(song, lines)
        rows[song["language"], "real", "cases"] += 1
        rows[song["language"], "real", "reported"] += bool(reports)
        print(f"real: {song['id']} ({why}): {len(reports)} reports", flush=True)
    for language in ("vi", "en"):
        if not rows[language, "right lyrics", "cases"]:
            continue
        table = []
        for kind in ["right lyrics", *KINDS, "real"]:
            cases = rows[language, kind, "cases"]
            found = None if kind in ("right lyrics", "real") else rows[language, kind, "found"] / (cases or 1)
            table.append([kind, cases, rows[language, kind, "reported"] / (cases or 1), found])
        per_song = rows[language, "right lyrics", "reports"] / rows[language, "right lyrics", "cases"]
        print(f"\n{name}, {language}: {per_song:.1f} reports per song with right lyrics\n")
        print(bench.table(["lyrics", "cases", "reported", "found"], table))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "", int(sys.argv[3]) if len(sys.argv) > 3 else 1)
