"""Speech to text first, then our own alignment (Sam's question 2): Whisper large-v3 writes down the
vocals with word times, and the lyrics words take the times of the words they match, letter by letter
(text.retime); the words it didn't hear share the gaps (finish.fill_untimed)."""

import hashlib
import json
from pathlib import Path

import numpy as np

from finish import fill_untimed
from text import language, regroup, retime

# Whisper's prompt is 224 tokens at most: about this many characters of lyrics.
PROMPT_CHARACTERS = 400
TRANSCRIPTS = Path(__file__).parent.parent / "cache" / "whisper"
_model = None


def transcript(audio: np.ndarray, language: str, prompt: str | None = None) -> list[tuple[str, float, float, float]]:
    """(word, start, end, probability) as Whisper large-v3 hears this audio. Cached: the lyrics check
    reads the same transcripts. The model loads on the first audio not in the cache."""
    global _model
    key = f"{language}|{prompt}|t0"
    name = hashlib.blake2b(audio.tobytes() + key.encode(), digest_size=16).hexdigest()
    file = TRANSCRIPTS / f"{name}.json"
    if not file.is_file():
        import whisper

        if _model is None:
            # fp16 weights: in fp32 (6 GB) the model fills the 8 GB card and runs 5× slower. LayerNorm
            # computes in fp32, so it keeps fp32 weights.
            _model = whisper.load_model("large-v3").half()
            for module in _model.modules():
                if isinstance(module, whisper.model.LayerNorm):
                    module.float()
        result = whisper.transcribe(
            _model,
            audio,
            language=language,
            word_timestamps=True,
            # No retries at higher temperatures: a chorus repeats, so it "fails" the compression check, and
            # a retry samples worse words (and costs 2–6 decodes).
            temperature=0.0,
            # Each 30 s window on its own: a window that went wrong can't make the next one loop.
            condition_on_previous_text=False,
            initial_prompt=prompt,
            carry_initial_prompt=prompt is not None,
        )
        words = [[w["word"], w["start"], w["end"], w["probability"]] for s in result["segments"] for w in s["words"]]
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(json.dumps(words, ensure_ascii=False), encoding="utf-8")
    return [tuple(word) for word in json.loads(file.read_text(encoding="utf-8"))]


def load(prompted: bool = False):
    def align(audio, lines: list[list[str]]) -> list[list]:
        # "Limited to the lyrics": the start of the lyrics as the prompt of every window.
        prompt = " ".join(" ".join(line) for line in lines)[:PROMPT_CHARACTERS] if prompted else None
        words = transcript(audio("vocals"), language(lines), prompt)
        flat = [t for line in retime([w[:3] for w in words], lines) for t in line]
        return regroup(fill_untimed(flat), lines)

    return align
