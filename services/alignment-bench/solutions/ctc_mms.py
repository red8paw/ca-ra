"""CTC forced alignment with the mms model (solutions/ctc.py MODELS) on ("vocals",)."""

from solutions import ctc


def load():
    return ctc.load(stems=("vocals",), model="mms")
