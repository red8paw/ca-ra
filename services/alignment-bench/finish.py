"""Makes an aligner's word times ready for the karaoke: every word timed, and a held word lit until the
voice stops."""

import numpy as np

from score import FRAME_SECONDS, Timing

# A word is lit at most this long: longer is a pause, not a held note ("Đường" 3.8 s, docs/alignment.md).
MAX_WORD_SECONDS = 4.0
# An untimed word with no timed neighbour on one side gets this long.
GUESS_SECONDS = 0.3


def fill_untimed(flat: list[Timing]) -> list[tuple[float, float]]:
    """Untimed words share the gap between their timed neighbours evenly."""
    out: list = list(flat)
    i = 0
    while i < len(out):
        if out[i] is not None:
            i += 1
            continue
        j = i
        while j < len(out) and out[j] is None:
            j += 1
        before = out[i - 1][1] if i > 0 else None
        after = out[j][0] if j < len(out) else None
        if before is None and after is None:
            raise ValueError("no word was timed")
        if before is None:
            before = max(0.0, after - GUESS_SECONDS * (j - i))
        if after is None:
            after = before + GUESS_SECONDS * (j - i)
        step = (after - before) / (j - i)
        for k in range(i, j):
            out[k] = (before + step * (k - i), before + step * (k - i + 1))
        i = j
    return out


def stretch_ends(flat: list[tuple[float, float]], voiced: np.ndarray) -> list[tuple[float, float]]:
    """Each word ends where the voice stops after it, but never after the next word starts."""
    out = []
    for index, (start, end) in enumerate(flat):
        limit = min(start + MAX_WORD_SECONDS, flat[index + 1][0] if index + 1 < len(flat) else 1e9)
        frame = int(end / FRAME_SECONDS)
        while frame < len(voiced) and voiced[frame] and (frame + 1) * FRAME_SECONDS <= limit:
            frame += 1
        out.append((start, min(max(end, frame * FRAME_SECONDS), limit)))
    return out
