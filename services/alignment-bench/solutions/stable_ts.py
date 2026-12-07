"""Baseline: the worker's aligner as it is (D48): stable-ts with Whisper large-v3 on the vocals."""

from text import language, retime


def load():
    # Imported here: a solution only loads its own model.
    import stable_whisper

    model = stable_whisper.load_model("large-v3")

    def align(audio, lines: list[list[str]]) -> list[list]:
        result = model.align(
            audio("vocals"),
            "\n".join(" ".join(line) for line in lines),
            language=language(lines),
            vad=True,
            original_split=True,
            remove_instant_words=False,
        )
        words = [(w.word, w.start, w.end) for segment in result.segments for w in segment.words]
        return retime(words, lines)

    return align
