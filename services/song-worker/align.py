"""Aligns lyrics to the vocals with stable-ts (Whisper large-v3), as in v1 step 04.

Runs in the ca-ra-models env, in its own process (steps.py), so a crash only fails the job.
Usage: python align.py <vocals.mp3> <lyrics.txt> <en|vi> <align.json>
"""

import re
import sys
import warnings
from pathlib import Path


def failed_word_count(messages: list[str]) -> int:
    """stable-ts warns e.g. "Failed to align the last 2/354 words after 03:54.256." before it
    crashes. 3 when no warning says how many (v1's default)."""
    for message in messages:
        if match := re.search(r"Failed to align the last (\d+)/", message):
            return int(match.group(1))
    return 3


def drop_last_words(lyrics: str, count: int) -> str:
    """The lyrics without their last `count` words, keeping the line breaks."""
    lines = lyrics.rstrip().splitlines()
    while count > 0 and lines:
        words = lines[-1].split()
        if count >= len(words):
            count -= len(words)
            lines.pop()
        else:
            lines[-1] = " ".join(words[:-count])
            count = 0
    return "\n".join(lines)


def main() -> None:
    vocals, lyrics_file, language, out = sys.argv[1:]
    lyrics = Path(lyrics_file).read_text(encoding="utf-8")

    # Imported here, so the tests can import the helpers above without the models.
    import stable_whisper

    model = stable_whisper.load_model("large-v3")

    def align(text: str):
        return model.align(
            vocals,
            text,
            language=language,
            vad=True,
            original_split=True,  # one segment per lyrics line
            remove_instant_words=True,
        )

    with warnings.catch_warnings(record=True) as caught:
        warnings.simplefilter("always")
        try:
            result = align(lyrics)
        except IndexError:
            # A stable-ts bug: it crashes when it can't align the last words. v1 dropped them and
            # retried; karaoke.py fails the job if too many are gone.
            count = failed_word_count([str(w.message) for w in caught])
            print(f"stable-ts crashed; retrying without the last {count} words", flush=True)
            result = align(drop_last_words(lyrics, count))
    for warning in caught:
        print(f"warning: {warning.message}", flush=True)

    result.save_as_json(out)


if __name__ == "__main__":
    main()
