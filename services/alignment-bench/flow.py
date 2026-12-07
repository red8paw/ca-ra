"""The whole alignment flow for one song, as the song pipeline would run it (D84):

  1. language     from the lyrics text (Vietnamese marks or not)
  2. lyrics check what is heard against the lyrics, then Claude (lyrics_eval.CHECKERS["ctc3_claude"]):
                  specific errors → status "lyrics", no karaoke
  3. alignment    CTC forced alignment over the whole song, on the vocals and the mix, letters less
                  likely where the vocals are silent (solutions/ctc.py)
  4. finish       untimed words filled, held words lit until the voice stops
  5. verify       lines the aligner is unsure of → status "check"; none → status "ok"
"""

from check import lines_to_check
from finish import fill_untimed, stretch_ends
from score import voiced_frames
from solutions import ctc
from text import language, regroup

# The acoustic model per lyrics language (solutions/ctc.py MODELS), chosen on the bench.
MODEL = {"vi": "vi", "en": "en"}
# Log penalty on letters in silent frames: best on both languages (bench: 2, 3, 5 tried).
SILENCE = 3


def load(check_lyrics=None):
    """check_lyrics(song, lines) → reports, or None to skip step 2 (lyrics_eval.CHECKERS)."""
    aligners = {name: ctc.load(stems=("vocals", "original"), model=name, silence=SILENCE) for name in set(MODEL.values())}

    def run(song: dict, audio, lines: list[list[str]]) -> dict:
        reports = check_lyrics(song, lines) if check_lyrics else []
        if reports:
            return {"status": "lyrics", "errors": reports}
        timings, sure = aligners[MODEL[language(lines)]](audio, lines)
        flat = fill_untimed([t for line in timings for t in line])
        timings = regroup(stretch_ends(flat, voiced_frames(audio("vocals"))), lines)
        check = lines_to_check(timings, sure)
        return {"status": "check" if check else "ok", "lines": timings, "sure": sure, "check": check}

    return run


def as_solution():
    """The flow as a bench solution (no lyrics check): its timings and confidences."""
    run = load()

    def align(audio, lines: list[list[str]]):
        result = run({}, audio, lines)
        return result["lines"], result["sure"]

    return align

