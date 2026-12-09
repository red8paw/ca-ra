"""The alignment flow for one song: lyrics and stems in, word times or a lyrics error out.

  1. language      from the lyrics text (text.language)
  2. lyrics check  what is heard against the lyrics, then Claude (lyrics_check.py): errors → "lyrics"
  3. alignment     CTC forced alignment, the language's model, both stems, silence (align.py)
  4. finish        untimed words filled, held words lit until the voice stops (finish.py)
  5. verify        lines the aligner is unsure of → "check"; none → "ok" (verify.py)

Why each step, and its limits: docs/benches/alignment/solution.md.
"""

import align
import lyrics_check
from finish import fill_untimed, stretch_ends
from text import language, regroup
from verify import lines_to_check


def load(check_lyrics: bool = True):
    """run(audio, lines) → {"status": "lyrics", "errors"} or {"status": "ok" | "check", "lines": word
    times by line, "sure": confidences, "check": line indices}. check_lyrics=False: steps 3 to 5 only
    (the bench scores the alignment on right lyrics)."""
    aligners = {name: align.load(name) for name in align.MODELS}

    def run(audio, lines: list[list[str]]) -> dict:
        lang = language(lines)
        if check_lyrics and (errors := lyrics_check.check(audio, lines, lang)):
            return {"status": "lyrics", "errors": errors}
        timings, sure = aligners[lang](audio, lines)
        flat = fill_untimed([t for line in timings for t in line])
        timings = regroup(stretch_ends(flat, align.voiced_frames(audio("vocals"))), lines)
        check = lines_to_check(timings, sure)
        return {"status": "check" if check else "ok", "lines": timings, "sure": sure, "check": check}

    return run
