"""CTC forced alignment with the en model (solutions/ctc.py MODELS) on ("vocals",)."""

from solutions import ctc


def load():
    return ctc.load(stems=("vocals",), model="en")
