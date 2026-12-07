"""ctc.py on the vocals and the original mix together: the average of the model's guesses on both."""

from solutions import ctc


def load():
    return ctc.load(stems=("vocals", "original"))
