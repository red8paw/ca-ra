"""stable-ts align.json → karaoke.json v2.0 (D40, v1 step 05), with checks for a bad alignment.

The structure checks mirror syncedLyricsSchema in packages/lyrics-core: the player rejects a file
that fails them, so the job fails here instead, with a message the admin can act on.
"""

from typing import Any

from api import Song

# Shorter gaps are noise between words, too short for a countdown.
MIN_BREAK_SECONDS = 3.0
# The last words stable-ts can't align are dropped (drop_unaligned_ending); more lost than this is a
# bad match.
MIN_ALIGNED_SHARE = 0.9
# A pause this long inside a line is a word stable-ts put in the wrong place (alignment-review.md)...
SPLIT_SECONDS = 3.0
# ...when the misplaced part sits this close to the next (or the previous) line.
GLUED_SECONDS = 2.0


class BadAlignment(Exception):
    pass


def ms(seconds: float) -> float:
    return round(seconds * 1000) / 1000


def drop_unaligned_ending(segments: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """stable-ts puts the last words it couldn't align at the very end of the song, with no
    duration (align.py). Nobody sings them there: they go, and so does their text."""
    kept = [{**segment, "words": list(segment.get("words") or [])} for segment in segments]
    for segment in reversed(kept):
        words = segment["words"]
        dropped = False
        while words and words[-1]["end"] <= words[-1]["start"]:
            words.pop()
            dropped = True
        if dropped and words:
            segment["text"] = "".join(word["word"] for word in words)
            segment["end"] = words[-1]["end"]
        if words:
            break
    return kept


def shifted(word: dict[str, Any], start: float) -> dict[str, Any]:
    return {**word, "start": start, "end": start + word["end"] - word["start"]}


def fix_split_lines(segments: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Puts back the words stable-ts glued to a neighbouring line, far from the rest of their own line
    (alignment-review.md, types A and C). The sung word stays where the singer is: next to its line.

    A, a parked last word: alone after a long pause, it ends just before the next line. It was
    sung right after the word before it, often as a held note: it moves back there.
    C, early first words: fewer than the rest of the line, they start just after the previous
    line. They move forward, to end where the rest of their line starts."""
    fixed = []
    for index, segment in enumerate(segments):
        words = list(segment["words"])
        before = fixed[-1] if fixed else None
        after = segments[index + 1] if index + 1 < len(segments) else None
        gaps = [
            i for i in range(1, len(words)) if words[i]["start"] - words[i - 1]["end"] > SPLIT_SECONDS
        ]
        if gaps:
            i = gaps[0]
            if (
                i == len(words) - 1
                and after is not None
                and after["start"] - words[-1]["end"] < GLUED_SECONDS
            ):
                words[-1] = shifted(words[-1], words[-2]["end"])
            elif (
                i < len(words) - i
                and before is not None
                and words[0]["start"] - before["end"] < GLUED_SECONDS
            ):
                delta = words[i]["start"] - words[i - 1]["end"]
                words[:i] = [shifted(word, word["start"] + delta) for word in words[:i]]
        fixed.append({**segment, "words": words, "start": words[0]["start"], "end": words[-1]["end"]})
    return fixed


def convert(aligned: dict[str, Any], song: Song) -> dict[str, Any]:
    words: list[dict[str, Any]] = []
    lines: list[dict[str, Any]] = []
    # A line without words would point to words that don't exist.
    segments = [segment for segment in drop_unaligned_ending(aligned["segments"]) if segment["words"]]
    for segment in fix_split_lines(segments):
        segment_words = segment["words"]
        first = len(words)
        for index, word in enumerate(segment_words):
            words.append(
                {
                    "text": word["word"].strip(),
                    "start": ms(word["start"]),
                    "end": ms(word["end"]),
                    "lineIndex": len(lines),
                    "wordIndex": index,
                }
            )
        lines.append(
            {
                "text": segment["text"].strip(),
                "start": ms(segment["start"]),
                "end": ms(segment["end"]),
                "wordStartIndex": first,
                "wordEndIndex": len(words) - 1,
            }
        )

    check(lines, len(words), song.lyrics or "")
    return {
        "version": "2.0",
        "metadata": {
            "songId": song.id,
            "title": song.title,
            "artist": song.artist,
            "language": song.language,
            "duration": float(song.duration_seconds or 0),
        },
        "words": words,
        "lines": lines,
        "breaks": [
            {"start": ms(section["start"]), "end": ms(section["end"])}
            for section in aligned.get("nonspeech_sections") or []
            if section["end"] - section["start"] >= MIN_BREAK_SECONDS
        ],
    }


def check(lines: list[dict[str, Any]], word_count: int, lyrics: str) -> None:
    lyric_lines = [line for line in lyrics.splitlines() if line.strip()]
    lyric_words = sum(len(line.split()) for line in lyric_lines)

    if word_count == 0:
        raise BadAlignment("The alignment found no words. Check that the lyrics match the song.")
    if len(lyric_lines) > 1 and len(lines) == 1:
        raise BadAlignment(
            f"The alignment lost the line breaks (1 line instead of {len(lyric_lines)}). Retry."
        )
    if word_count < MIN_ALIGNED_SHARE * lyric_words:
        raise BadAlignment(
            f"Only {word_count} of {lyric_words} words were aligned. "
            "Check that the lyrics match the song."
        )
    if any(previous["start"] > line["start"] for previous, line in zip(lines, lines[1:])):
        raise BadAlignment("The aligned lines are not in time order. Retry.")
