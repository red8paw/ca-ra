"""ctc.py on the original mix. The model was trained on whole songs, and the lead-vocals stem loses
lines a second voice sings (02, 09, 46: found by the lyrics check)."""

from solutions import ctc


def load():
    return ctc.load(stems=("original",))
