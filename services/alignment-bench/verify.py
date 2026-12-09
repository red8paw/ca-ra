"""Step 5: the lines a person should check, from the aligner's own confidence. A song with none is
published as it is. Why: docs/benches/alignment/solution.md."""

# A line (or a cut-off edge word) the aligner is less sure of than this goes to a person.
SURE = 0.2
# A first or last word this far from the rest of its line is cut off from it.
CUT_OFF_SECONDS = 2.0


def lines_to_check(timings: list[list], sure: list[list[float | None]]) -> list[int]:
    """The aligner's mean confidence over the line is under SURE, or an unsure first or last word is cut
    off from the rest (30: "Cảm" placed in the break before its line). Untimed words don't count."""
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
