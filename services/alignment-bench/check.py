"""Checks the lyrics against what is sung, before the bench uses them (D84). The Vietnamese song model
(solutions/ctc.py) writes down what it hears, and also places the lyrics (forced alignment). Each
lyrics line is compared, letter by letter, with what was heard during its time: a line nobody sings,
or a sung part missing from the lyrics, shows up. By time, not by text order, so three copies of a
chorus can't be matched to the wrong copy."""

from difflib import SequenceMatcher

from text import key

# A run of this many heard words outside every lyrics line: likely sung lyrics missing from the text.
EXTRA_WORDS = 4
# A line (or a cut-off edge word) the aligner is less sure of than this goes to a person.
SURE = 0.2
# A first or last word this far from the rest of its line is cut off from it.
CUT_OFF_SECONDS = 2.0


def heard_words(best: list[int], tokens: dict[int, str], blank: int, seconds_per_frame: float):
    """The model's best guess per frame → (word, start) pairs (greedy CTC: merge repeats, drop
    blanks, split on the word separator "|")."""
    words: list[tuple[str, float]] = []
    current, start, previous = "", 0.0, blank
    for frame, token in enumerate([*best, blank]):
        if token != previous and token != blank:
            letter = tokens[token]
            if letter == "|":
                if current:
                    words.append((current, start))
                current = ""
            else:
                if not current:
                    start = frame * seconds_per_frame
                current += letter
        previous = token
    if current:
        words.append((current, start))
    return words


def compare(lines: list[list[str]], timings: list[list], heard: list[tuple[str, float]]) -> dict:
    """Per lyrics line, how alike (0–1) its letters and the letters heard in its time are; and the
    runs of heard words that fall in no line, as (start, end, words)."""
    used: set[int] = set()
    likeness = []
    for line, line_timings in zip(lines, timings, strict=True):
        timed = [t for t in line_timings if t is not None]
        if not timed:
            likeness.append(0.0)
            continue
        inside = [i for i, (_, s) in enumerate(heard) if timed[0][0] - 0.1 <= s < timed[-1][1]]
        used.update(inside)
        written = "".join(key(word) for word in line)
        sung = "".join(key(heard[i][0]) for i in inside)
        likeness.append(SequenceMatcher(None, written, sung, autojunk=False).ratio())
    extra, run = [], []
    for i, word in enumerate([*heard, None]):
        if word is not None and i not in used:
            run.append(word)
            continue
        if len(run) >= EXTRA_WORDS:
            # The run ends about a word after its last word starts.
            extra.append((run[0][1], run[-1][1] + 0.5, " ".join(w for w, _ in run)))
        run = []
    return {"lines": likeness, "extra": extra}


def lines_to_check(timings: list[list], sure: list[list[float | None]]) -> list[int]:
    """The lines a person should check: the aligner's mean confidence over the line is under SURE, or
    an unsure first or last word is cut off from the rest (30: "Cảm" placed in the break before its
    line). Untimed words don't count."""
    flagged = []
    for index, (line_timings, line_sure) in enumerate(zip(timings, sure, strict=True)):
        words = [(t, s) for t, s in zip(line_timings, line_sure, strict=True) if t and s is not None]
        if not words or sum(s for _, s in words) / len(words) < SURE or is_cut_off(words):
            flagged.append(index)
    return flagged


def is_cut_off(words: list[tuple[tuple[float, float], float]]) -> bool:
    if len(words) < 2:
        return False
    (first, first_sure), (second, _) = words[0], words[1]
    (before_last, _), (last, last_sure) = words[-2], words[-1]
    first_cut = second[0] - first[1] > CUT_OFF_SECONDS and first_sure < SURE
    return first_cut or (last[0] - before_last[1] > CUT_OFF_SECONDS and last_sure < SURE)
