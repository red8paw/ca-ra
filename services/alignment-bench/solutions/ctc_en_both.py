"""CTC forced alignment with the en model (solutions/ctc.py MODELS) on ("vocals", "original")."""

from solutions import ctc


def load():
    return ctc.load(stems=("vocals", "original"), model="en")
