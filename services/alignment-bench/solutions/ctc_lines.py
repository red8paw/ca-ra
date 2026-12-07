"""Line first, then words (Sam's question 1): ctc_both places every line over the whole song; then each
line's words are placed again inside the line's own window, on the vocals stem alone (the cleanest
voice), so no other line can pull them."""

import numpy as np

from solutions import ctc
from text import regroup

# The line's window: its time from the first pass, and this much more on each side.
MARGIN_SECONDS = 0.5


def load(model: str = "vi"):
    import torch

    log_probs, tokens = ctc.load_model(model)

    def align(audio, lines: list[list[str]]) -> tuple[list[list], list[list]]:
        lead = log_probs(audio("vocals"))
        both = torch.logsumexp(torch.stack([lead, log_probs(audio("original"))]), 0) - np.log(2)
        flat, sure = ctc.viterbi(both, [word for line in lines for word in line], tokens)
        timings, sures = regroup(flat, lines), regroup(sure, lines)
        frame = ctc.FRAME / ctc.RATE
        for n, line in enumerate(lines):
            timed = [t for t in timings[n] if t]
            if not timed:
                continue
            first = max(0, int((timed[0][0] - MARGIN_SECONDS) / frame))
            last = min(len(lead), int((timed[-1][1] + MARGIN_SECONDS) / frame))
            try:
                words, line_sure = ctc.viterbi(lead[first:last], line, tokens)
            except RuntimeError:
                continue  # the window is too short for the line's letters: keep the first pass
            shift = first * frame
            timings[n] = [None if t is None else (t[0] + shift, t[1] + shift) for t in words]
            sures[n] = line_sure
        return timings, sures

    return align
