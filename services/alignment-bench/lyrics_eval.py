"""Does the lyrics check find bad lyrics, and where? (the second target, D84)

  python lyrics_eval.py <checker> [song filter] [every n-th song]

Every song with right lyrics is checked as it is (a report there is a false alarm), then once per kind of
mistake in corrupt.py. Real cases too: the songs with BAD_LYRICS, and the tags of the songs fixed by hand.
A checker is CHECKERS[name](song, lines) → its reports, each {"line": index or None, "start", "end",
"why"}. A report finds the mistake when it names one of the wrong lines, or when its time overlaps the
singing whose lines are missing (± 2 s).
"""

import hashlib
import json
import random
import subprocess
import sys
from collections import Counter

import numpy as np

import bench
from check import compare, heard_words
from corrupt import KINDS, corrupt
from solutions import ctc
from text import is_interjection, is_vietnamese, lyric_lines, regroup

SLACK = 2.0
# The songs fixed by hand (README): their tag still has the bad lyrics.
FIXED = {
    "01 - Viết Tình Ca": "lines sorted A to Z",
    "40 - Hái Hoa Rừng Cho Em": "lines sorted A to Z",
    "09 - Vầng Trăng Khóc": "the second round missing",
    "44 - Chuyện Tình Không Dĩ Vãng": "the last line cut short",
    "65 - Ước Gì": "3 lines nobody sings",
}


# A line less alike than this to what is heard in its time is reported.
ALIKE = 0.5
_emissions: dict[str, tuple] = {}


def emissions(song: dict, model: str = "vi") -> tuple:
    """(vocals, average of both stems, Tokens) for the song, kept for its next lyrics."""
    import torch

    if (song["id"], model) not in _emissions:
        log_probs, tokens = ctc.load_model(model)
        lead = log_probs(bench.audio(song, "vocals"))
        both = torch.logsumexp(torch.stack([lead, log_probs(bench.audio(song, "original"))]), 0) - np.log(2)
        _emissions.clear()
        _emissions[song["id"], model] = (lead, both, tokens)
    return _emissions[song["id"], model]


def check_ctc(song: dict, lines: list[list[str]]) -> list[dict]:
    """The Vietnamese model's transcript of the vocals, against the lyrics placed by forced alignment
    (check.compare): a line unlike what is heard in its time, and sung words in no line."""
    lead, both, tokens = emissions(song)
    names = {i: letter for letter, i in tokens.letters.items()} | {tokens.separator: "|"}
    heard = heard_words(lead.argmax(-1).tolist(), names, tokens.blank, ctc.FRAME / ctc.RATE)
    flat, _ = ctc.viterbi(both, [word for line in lines for word in line], tokens)
    timings = regroup(flat, lines)
    result = compare(lines, timings, heard)
    reports = []
    for index, (alike, line_timings) in enumerate(zip(result["lines"], timings, strict=True)):
        timed = [t for t in line_timings if t]
        if alike < ALIKE and timed:
            reports.append({"line": index, "start": timed[0][0], "end": timed[-1][1], "why": f"{alike:.0%} alike"})
    for start, end, words in result["extra"]:
        reports.append({"line": None, "start": start, "end": end, "why": f"in no line: {words}"})
    return reports


# A run of words in no line is sung lyrics when the model is this sure of its letters; noise from the
# instruments ("tan tn an") scores 0.4–0.6, missing lyrics 0.85–1.0 (2026-12-07).
SURE_RUN = 0.75
# A word the aligner is this unsure of is not sung (with alike_some in check_ctc2).
NOT_HEARD = 0.02
# Words heard in a line's time beyond its own, for "the lyrics lack words here": on right lyrics, 7 of
# 3,969 lines reach it (vi and en), and 2 of those are lines checkable() leaves out.
MORE_WORDS = 6


def checkable(line: list[str], language: str = "vi") -> bool:
    """Not all interjections, and in a Vietnamese song every word could be Vietnamese: the Vietnamese
    model can't be compared with "Hoh" or "I love you"."""
    if all(is_interjection(word) for word in line):
        return False
    return language != "vi" or all(is_vietnamese(word) for word in line)


def line_reports(
    song: dict, lines: list[list[str]], timings: list, sures: list, heards: dict, alike: float, alike_some: float | None
) -> tuple[list[dict], dict]:
    """A report per line unlike what any listener heard in its time (heards: name → [(word, start)]), a
    "missing" report per line in whose time every listener heard many more words than it has (a missing
    chorus: the next line is stretched over it), and each listener's check.compare."""
    compares = {name: compare(lines, timings, heard) for name, heard in heards.items()}
    reports = []
    for index, line in enumerate(lines):
        timed = [t for t in timings[index] if t]
        best = max(c["lines"][index] for c in compares.values())
        weakest = min((s for s in sures[index] if s is not None), default=0.0)
        # A wrong word: the line is a bit unlike what is heard, and the aligner found nothing of one
        # word (95 % of lines with 3 wrong words have a word under 0.01; right lines rarely do).
        wrong = best < alike or (alike_some is not None and best < alike_some and weakest < NOT_HEARD)
        if wrong and timed and checkable(line, song["language"]):
            start, end = timed[0][0], timed[-1][1]
            heard = {name: words_in(h, start, end) for name, h in heards.items()}
            why = f"{best:.0%} alike, weakest word {weakest:.2f}"
            reports.append({"line": index, "start": start, "end": end, "why": why, "heard": heard})
        if timed and checkable(line, song["language"]):
            start, end = timed[0][0], timed[-1][1]
            more = min(sum(start <= at < end for _, at in h) for h in heards.values()) - len(line)
            if more >= MORE_WORDS:
                why = f"{more} more words heard in line {index}'s time"
                reports.append({"line": None, "start": start, "end": end, "why": why, "after": index})
    return reports, compares


def missing_report(timings: list, start: float, end: float, words: str) -> dict:
    after = max((i for i, t in enumerate(timings) if t and t[0] and t[0][0] < start), default=-1)
    return {"line": None, "start": start, "end": end, "why": f"in no line: {words}", "after": after}


def aligned(song: dict, lines: list[list[str]]) -> tuple:
    """The lyrics placed by the song's language model on both stems: timings, confidences, emissions."""
    lead, both, tokens = emissions(song, {"vi": "vi", "en": "en"}[song["language"]])
    flat, sure = ctc.viterbi(both, [word for line in lines for word in line], tokens)
    return regroup(flat, lines), regroup(sure, lines), (lead, both, tokens)


def check_ctc2(
    song: dict, lines: list[list[str]], alike: float = ALIKE, alike_some: float | None = None, whisper: bool = False
) -> list[dict]:
    """check_ctc, but a line is heard in the vocals or in both stems (a second voice is only in the mix),
    lines it can't judge are left out, and a run in no line needs the model to be sure of it. whisper:
    Whisper large-v3's transcript of the vocals is a third listener."""
    timings, sures, (lead, both, tokens) = aligned(song, lines)
    names = {i: letter.lower() for letter, i in tokens.letters.items()} | {tokens.separator: "|"}
    heards = {
        "vocals": heard_words(lead.argmax(-1).tolist(), names, tokens.blank, ctc.FRAME / ctc.RATE),
        "mix": heard_words(both.argmax(-1).tolist(), names, tokens.blank, ctc.FRAME / ctc.RATE),
    }
    if whisper:
        from solutions.whisper_asr import transcript

        words = transcript(bench.audio(song, "vocals"), song["language"])
        heards["whisper"] = [(word, start) for word, start, _, _ in words]
    reports, compares = line_reports(song, lines, timings, sures, heards, alike, alike_some)
    best_path, sureness = lead.argmax(-1), lead.max(-1).values.exp()
    for start, end, words in compares["vocals"]["extra"]:
        frames = slice(int(start * ctc.RATE / ctc.FRAME), int(end * ctc.RATE / ctc.FRAME))
        letters = best_path[frames] != tokens.blank
        if letters.any() and sureness[frames][letters].mean() >= SURE_RUN:
            reports.append(missing_report(timings, start, end, words))
    return reports


_flow = None
_audio: dict = {}


def check_verify(song: dict, lines: list[list[str]]) -> list[dict]:
    """Not a lyrics check: the flow's last step (flow.py), the lines the aligner is unsure of. Does it
    catch the mistakes the lyrics check misses?"""
    global _flow
    import flow

    _flow = _flow or flow.load()
    if _audio.get("id") != song["id"]:
        _audio.clear()
        _audio["id"] = song["id"]

    def audio(stem: str):
        if stem not in _audio:
            _audio[stem] = bench.audio(song, stem)
        return _audio[stem]

    result = _flow(song, audio, lines)
    timings = result["lines"]
    return [{"line": i, "start": timings[i][0][0], "end": timings[i][-1][1], "why": "unsure"} for i in result["check"]]


def words_in(heard: list[tuple[str, float]], start: float, end: float) -> str:
    return " ".join(word for word, at in heard if start - 0.1 <= at < end)


JUDGE = """You check karaoke lyrics against what a speech model heard in the singing. The transcript is
imperfect: it mishears fast singing, merges words, writes English as Vietnamese sounds, and adds noise
letters in music. "vocals" is heard in the lead singer's track, "mix" in the whole song (it also has the
backing singers), "whisper" by a stronger speech model in the lead singer's track."""

ASK = """Song in {language}. For each lyrics line, answer "ok" if the singer most likely sings it there (what
is heard is a plausible mishearing), "wrong" if different words are sung (the lyrics line is wrong or not
sung there). Answer only JSON: [{{"item": n, "verdict": "...", "reason": "..."}}]

{items}"""


def judge(song: dict, lines: list[list[str]], reports: list[dict]) -> list[dict]:
    """The line reports Claude (claude -p, Sonnet, no tools) still finds wrong, given what was heard,
    and every report of missing words (those had no false alarms on the bench). One call per song; the
    answers are cached, so a run again costs nothing."""
    line_reports = [r for r in reports if r["line"] is not None]
    if not line_reports:
        return reports
    items = []
    for n, report in enumerate(line_reports, 1):
        i = report["line"]
        around = " / ".join(" ".join(line) for line in lines[max(0, i - 1) : i + 2])
        heard = " | ".join(f'heard ({name}) "{text}"' for name, text in report["heard"].items())
        items.append(f'Item {n}: lyrics line "{" ".join(lines[i])}" | {heard} | lines around it: "{around}"')
    language = {"vi": "Vietnamese", "en": "English"}[song["language"]]
    prompt = ASK.format(language=language, items="\n".join(items))
    cached = bench.CACHE / "claude" / f"{hashlib.blake2b(prompt.encode(), digest_size=16).hexdigest()}.txt"
    if not cached.is_file():
        answer = subprocess.run(
            ["claude", "-p", prompt, "--model", "sonnet", "--output-format", "json", "--no-session-persistence"]
            + ["--tools", "", "--strict-mcp-config", "--disable-slash-commands", "--setting-sources", ""]
            + ["--system-prompt", JUDGE],
            capture_output=True,
            encoding="utf-8",
            cwd=bench.CACHE,
            timeout=300,
            check=True,
        ).stdout
        cached.parent.mkdir(parents=True, exist_ok=True)
        cached.write_text(json.loads(answer)["result"], encoding="utf-8")
    text = cached.read_text(encoding="utf-8")
    verdicts = {v["item"]: v["verdict"] for v in json.loads(text[text.index("[") : text.rindex("]") + 1])}
    kept = [r for n, r in enumerate(line_reports, 1) if verdicts.get(n, "wrong") == "wrong"]
    return kept + [r for r in reports if r["line"] is None]


CHECKERS = {
    "ctc": check_ctc,
    "ctc2": check_ctc2,
    "ctc2_60": lambda song, lines: check_ctc2(song, lines, 0.6),
    "ctc2_70": lambda song, lines: check_ctc2(song, lines, 0.7),
    "ctc3": lambda song, lines: check_ctc2(song, lines, 0.5, 0.85),
    "ctc3_claude": lambda song, lines: judge(song, lines, check_ctc2(song, lines, 0.5, 0.85)),
    "verify": check_verify,
    "ctc3_whisper": lambda song, lines: check_ctc2(song, lines, 0.5, 0.85, whisper=True),
    "ctc3_whisper_claude": lambda song, lines: judge(song, lines, check_ctc2(song, lines, 0.5, 0.85, whisper=True)),
}


def tag_lyrics(song: dict) -> list[list[str]]:
    return lyric_lines(bench.tags(song).get("lyrics", ""))


def sung_time(song: dict, first: int, end: int) -> tuple[float, float]:
    """When the right lyrics' lines first..end-1 are sung: the word truth if the song has it, else
    ctc_finished (98 % right on the bench)."""
    if words := bench.truth(song):
        lines = bench.lyrics(song)
        a, b = sum(len(line) for line in lines[:first]), sum(len(line) for line in lines[:end])
        return words[a][0], words[b - 1][1]
    loaded = bench.load_result("ctc_finished", song)
    if loaded is None:
        sys.exit(f"run ctc_finished on {song['id']} first")
    timed = [t for line in loaded[1][first:end] for t in line if t]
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
