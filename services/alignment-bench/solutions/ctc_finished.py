"""ctc_both, then finish.py: untimed words filled, held words lit until the voice stops. What the
karaoke would get, with the confidence that picks the lines a person should check."""

from finish import fill_untimed, stretch_ends
from score import voiced_frames
from solutions import ctc
from text import regroup


def load():
    both = ctc.load(stems=("vocals", "original"))

    def align(audio, lines: list[list[str]]) -> tuple[list[list], list[list]]:
        timings, sure = both(audio, lines)
        flat = fill_untimed([t for line in timings for t in line])
        return regroup(stretch_ends(flat, voiced_frames(audio("vocals"))), lines), sure

    return align
