"""The evaluation (D84), the same for every solution.

Reference: the line start times in each .flac's SYNCEDLYRICS tag (LRC, made by people). They time
line starts only, so the accuracy numbers are about the first word of each line. Some references are
shifted for the whole song (made for another copy: 0.8 s late on 32 and 43, by the voice), so each
song's errors are measured after its median offset; the offsets are reported on their own. The checks with no
reference (pile-ups, words in silence, untimed words) work on any song, so production can use them.

Word truth (the English JamendoLyrics songs): every word's start, timed by people on this very audio. Scored
with no offset: AAE (mean absolute error of word starts) and PCO (share of starts within 0.3 s), the metrics
of the lyrics alignment papers.
"""

import re
from difflib import SequenceMatcher
from statistics import median

import numpy as np

from check import lines_to_check
from text import clean, key

Timing = tuple[float, float] | None  # (start, end) in seconds; None: the solution couldn't time it

LRC_LINE = re.compile(r"^\[(\d+):(\d+(?:\.\d+)?)\](.*)$")
HITS = (0.3, 0.5, 1.0)
# A line this far off (or untimed) is lost: the viewer sees the wrong line, not a late one.
LOST_SECONDS = 2.0
# 4+ words starting this close: the aligner lost the singer and squeezed the words (docs/alignment.md, B).
PILEUP_WORDS, PILEUP_SECONDS = 4, 0.08
FRAME_SECONDS = 0.02
# Voiced: within this many dB of the song's loud level (its 95th percentile frame).
VOICED_DB = 30
# A word with less than this share of voiced frames sits in silence.
SILENT_SHARE = 0.2


def parse_lrc(text: str) -> list[tuple[float, list[str]]]:
    """(start, words) per sung line. [] for an unsynced file (every time 0)."""
    lines = []
    for raw in clean(text).splitlines():
        found = LRC_LINE.match(raw.strip())
        if found and found[3].strip():
            lines.append((int(found[1]) * 60 + float(found[2]), found[3].split()))
    return lines if len({start for start, _ in lines}) > 1 else []


def reference_starts(
    reference: list[tuple[float, list[str]]], lines: list[list[str]]
) -> list[tuple[float, int]]:
    """(time, index of the lyrics word that starts the line) for each reference line whose first word
    is in the lyrics. The lyrics and the reference can differ (line breaks, a missing part), so the
    words are matched as two sequences."""
    ref_keys, firsts = [], []
    for _, words in reference:
        firsts.append(len(ref_keys))
        ref_keys += [key(word) for word in words]
    lyric_keys = [key(word) for line in lines for word in line]
    to_lyrics = {}
    matcher = SequenceMatcher(None, ref_keys, lyric_keys, autojunk=False)
    for block in matcher.get_matching_blocks():
        for k in range(block.size):
            to_lyrics[block.a + k] = block.b + k
    return [
        (start, to_lyrics[first])
        for (start, _), first in zip(reference, firsts)
        if first in to_lyrics
    ]


def voiced_frames(audio: np.ndarray, rate: int = 16000) -> np.ndarray:
    """One bool per 20 ms frame: is the voice loud enough to be singing?"""
    size = int(rate * FRAME_SECONDS)
    frames = audio[: len(audio) // size * size].reshape(-1, size)
    db = 10 * np.log10(np.mean(frames**2, axis=1) + 1e-12)
    return db >= np.percentile(db, 95) - VOICED_DB


def pileup_words(flat: list[Timing]) -> int:
    """Words in runs of PILEUP_WORDS+ whose starts come under PILEUP_SECONDS apart. Starts, not
    durations: CTC gives a held word a short span, which is fine once its end is stretched."""
    starts = [timing[0] for timing in flat if timing is not None]
    count, run = 0, 1
    for previous, start in zip([None, *starts], [*starts, None]):
        if previous is not None and start is not None and start - previous < PILEUP_SECONDS:
            run += 1
            continue
        if run >= PILEUP_WORDS:
            count += run
        run = 1
    return count


def silent_words(flat: list[Timing], voiced: np.ndarray) -> int:
    count = 0
    for timing in flat:
        if timing is None:
            continue
        first = int(timing[0] / FRAME_SECONDS)
        frames = voiced[first : max(first + 1, int(timing[1] / FRAME_SECONDS))]
        if len(frames) and frames.mean() < SILENT_SHARE:
            count += 1
    return count


def score_song(
    reference: list[tuple[float, list[str]]],
    lines: list[list[str]],
    timings: list[list[Timing]],
    voiced: np.ndarray,
    sure: list[list[float | None]] | None = None,
    truth: list[tuple[float, float]] | None = None,
) -> dict:
    """sure: the solution's confidence per word, if it gives one (for the verification columns).
    truth: every word's (start, end), if the song has word times."""
    flat = [timing for line in timings for timing in line]
    assert len(flat) == sum(len(line) for line in lines), "a solution must time every lyrics word"
    raw = [
        None if flat[index] is None else flat[index][0] - start
        for start, index in reference_starts(reference, lines)
    ]
    timed = [error for error in raw if error is not None]
    offset = median(timed) if timed else 0.0
    return {
        "errors": [None if error is None else error - offset for error in raw],
        "offset": offset,
        "words": len(flat),
        "untimed": sum(timing is None for timing in flat),
        "pileup": pileup_words(flat),
        "silent": silent_words(flat, voiced),
        "lines": len(lines),
        "to check": None if sure is None else len(lines_to_check(timings, sure)),
        "word errors": None
        if truth is None
        else [None if t is None else t[0] - start for t, (start, _) in zip(flat, truth, strict=True)],
    }


def is_lost(error: float | None) -> bool:
    return error is None or abs(error) > LOST_SECONDS


def summary(songs: list[dict]) -> dict:
    """One row of the results table, from score_song of every song."""
    errors = [error for song in songs for error in song["errors"]]
    timed = sorted(abs(error) for error in errors if error is not None)
    with_ref = [song for song in songs if song["errors"]]
    words = sum(song["words"] for song in songs) or 1
    lines = len(errors) or 1
    return {
        "songs": len(songs),
        "lines": len(errors),
        **{f"hit@{s}": sum(e is not None and abs(e) <= s for e in errors) / lines for s in HITS},
        "lost": sum(is_lost(error) for error in errors) / lines,
        # The automation number: songs a person wouldn't need to fix.
        "clean songs": sum(not any(is_lost(e) for e in song["errors"]) for song in with_ref)
        / (len(with_ref) or 1),
        "last line": sum(not is_lost(song["errors"][-1]) for song in with_ref) / (len(with_ref) or 1),
        "median": median(timed) if timed else None,
        "p90": timed[int(0.9 * (len(timed) - 1))] if timed else None,
        # The song's own offset, which the errors above leave out.
        "offset": median(song["offset"] for song in with_ref) if with_ref else None,
        "big offsets": sum(abs(song["offset"]) > 0.5 for song in with_ref),
        "untimed": sum(song["untimed"] for song in songs) / words,
        "pileup": sum(song["pileup"] for song in songs) / words,
        "silent": sum(song["silent"] for song in songs) / words,
        **verification(songs),
        **word_metrics(songs),
    }


def word_metrics(songs: list[dict]) -> dict:
    """AAE, PCO and p90 over the words of the songs with word truth; an untimed word counts as 10 s off."""
    errors = [10.0 if e is None else abs(e) for s in songs if s["word errors"] for e in s["word errors"]]
    if not errors:
        return {"AAE": None, "PCO": None, "word p90": None}
    return {
        "AAE": sum(errors) / len(errors),
        "PCO": sum(e <= 0.3 for e in errors) / len(errors),
        "word p90": sorted(errors)[int(0.9 * (len(errors) - 1))],
    }


def verification(songs: list[dict]) -> dict:
    """How far the solution's own confidence can be trusted (check.lines_to_check): songs with no line to
    check would be published as they are, so a lost line in one of them is a false OK."""
    if not songs or any(song["to check"] is None for song in songs):
        return {"auto-OK": None, "false OK": None, "lines to check": None}
    auto = [song for song in songs if song["to check"] == 0]
    return {
        "auto-OK": len(auto) / len(songs),
        "false OK": sum(any(is_lost(e) for e in song["errors"]) for song in auto),
        "lines to check": sum(song["to check"] for song in songs) / sum(song["lines"] for song in songs),
    }
