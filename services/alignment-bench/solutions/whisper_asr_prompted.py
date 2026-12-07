"""whisper_asr with the lyrics as Whisper's prompt: the words it writes lean to the lyrics' words."""

from solutions import whisper_asr


def load():
    return whisper_asr.load(prompted=True)
