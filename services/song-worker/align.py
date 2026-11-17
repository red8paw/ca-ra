"""Aligns lyrics to the vocals with stable-ts (Whisper large-v3), as in v1 step 04.

Runs in the ca-ra-models env, in its own process (steps.py), so a crash only fails the job.
Usage: python align.py <vocals file> <lyrics.txt> <en|vi> <align.json>
"""

import sys
import warnings
from pathlib import Path


def main() -> None:
    vocals, lyrics_file, language, out = sys.argv[1:]
    lyrics = Path(lyrics_file).read_text(encoding="utf-8")

    # Imported here: only the models env has it.
    import stable_whisper

    model = stable_whisper.load_model("large-v3")

    with warnings.catch_warnings(record=True) as caught:
        warnings.simplefilter("always")
        result = model.align(
            vocals,
            lyrics,
            language=language,
            vad=True,
            original_split=True,  # one segment per lyrics line
            # Off: the last words stable-ts can't align (e.g. an outro the singer doesn't sing) come at
            # the very end with no duration, and karaoke.py drops them. On, stable-ts skips them and
            # then crashes splitting the lines (IndexError); v1's drop-and-retry failed on real songs.
            remove_instant_words=False,
        )
    for warning in caught:
        print(f"warning: {warning.message}", flush=True)
    result.save_as_json(out)


if __name__ == "__main__":
    main()
