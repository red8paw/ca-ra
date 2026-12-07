"""CTC forced alignment over the whole song with a wav2vec2 model trained on Vietnamese songs
(nguyenvulebinh/lyric-alignment: Zalo AI 2022, ~1,500 h of songs). One Viterbi path for the whole
song, not 30 s windows: every word gets a time, in order, and a long silence is just blank frames."""

import unicodedata

import numpy as np

from text import clean, regroup

MODEL = "nguyenvulebinh/lyric-alignment"
RATE = 16000
FRAME = 320  # samples per output frame: 20 ms
# The model sees 30 s at a time (attention over a whole song doesn't fit in 8 GB), with 1 s of
# context on each side so a chunk's edges aren't guessed from half a word.
CHUNK, CONTEXT = 30 * RATE, RATE
ONSET_GAP_SECONDS = 0.5
def load_model():
    """log_probs(audio) → (frames, vocab) tensor, and the vocab."""
    import torch
    from huggingface_hub import hf_hub_download
    from torch import nn
    from transformers import Wav2Vec2CTCTokenizer, Wav2Vec2ForCTC

    model = Wav2Vec2ForCTC.from_pretrained(MODEL).half().cuda().eval()
    # The checkpoint has a head that transformers doesn't know (model_handling.py in the author's
    # GitHub repo): 3 × (Linear, BatchNorm, LeakyReLU) between the encoder and lm_head.
    state = torch.load(hf_hub_download(MODEL, "pytorch_model.bin"), "cpu", weights_only=True)
    layers = []
    for _ in range(3):
        layers += [nn.Linear(1024, 1024), nn.BatchNorm1d(1024), nn.LeakyReLU()]
    head = nn.Sequential(*layers)
    names = {f"{kind}{block + 1}": 3 * block + offset for block in range(3) for kind, offset in (("linear", 0), ("bn", 1))}
    head.load_state_dict(
        {
            f"{names[k.split('.')[1]]}.{k.split('.')[2]}": v
            for k, v in state.items()
            if k.startswith("feature_transform.")
        }
    )
    head = head.half().cuda().eval()

    @torch.inference_mode()
    def log_probs(audio: np.ndarray) -> "torch.Tensor":
        out = []
        for start in range(0, len(audio), CHUNK):
            lo, hi = max(0, start - CONTEXT), min(len(audio), start + CHUNK + CONTEXT)
            x = torch.from_numpy(audio[lo:hi])
            x = (x - x.mean()) / (x.std() + 1e-7)  # the feature extractor's do_normalize
            hidden = model.wav2vec2(x[None].half().cuda()).last_hidden_state[0]
            logits = model.lm_head(head(hidden)).float()
            skip = (start - lo) // FRAME
            out.append(logits[skip : skip + (min(start + CHUNK, len(audio)) - start) // FRAME])
        return torch.log_softmax(torch.cat(out), -1).cpu()

    return log_probs, Wav2Vec2CTCTokenizer.from_pretrained(MODEL).get_vocab()


def viterbi(emission, words: list[str], vocab: dict[str, int]) -> tuple[list, list]:
    """(start, end) per word from one forced-alignment path; None for a word with no letter the
    model knows ("200", "-"). Also each word's confidence: how sure the model is of its letters where
    the path put them (0–1)."""
    import torch
    import torchaudio.functional as F

    blank = vocab["<pad>"]
    targets, owners = [], []
    for index, word in enumerate(words):
        ids = [vocab[ch] for ch in clean(word).lower() if ch in vocab and ch != "|"]
        if not ids:
            continue
        if targets:
            targets.append(vocab["|"])
            owners.append(None)
        targets += ids
        owners += [index] * len(ids)
    path, scores = F.forced_align(emission[None], torch.tensor([targets]), blank=blank)
    spans = F.merge_tokens(path[0], scores[0].exp(), blank=blank)
    letters: list[list] = [[] for _ in words]
    for span, token, index in zip(spans, targets, owners, strict=True):
        if index is not None:
            letters[index].append((token, span.start * FRAME / RATE, span.end * FRAME / RATE, span.score))
    vowels = {i for letter, i in vocab.items() if is_vowel(letter)}
    flat = [word_timing(found, vowels) if found else None for found in letters]
    sure = [sum(f[3] for f in found) / len(found) if found else None for found in letters]
    return flat, sure


def is_vowel(letter: str) -> bool:
    return len(letter) == 1 and unicodedata.normalize("NFD", letter)[0] in "aeiouy"


def word_timing(letters: list[tuple[int, float, float, float]], vowels: set[int]) -> tuple[float, float]:
    """A word's opening consonants come right before its vowel. Placed far before it, the path found
    them somewhere else (09: a weak "Đ" 30 s early, at the very start): the word starts at the vowel."""
    start = letters[0][1]
    first_vowel = next((i for i, letter in enumerate(letters) if letter[0] in vowels), 0)
    if first_vowel and letters[first_vowel][1] - letters[first_vowel - 1][2] > ONSET_GAP_SECONDS:
        start = letters[first_vowel][1]
    return start, letters[-1][2]


def load(stems: tuple[str, ...] = ("vocals",)):
    """Aligns on the average of the model's guesses over these stems."""
    import torch

    log_probs, vocab = load_model()

    def align(audio, lines: list[list[str]]) -> list[list]:
        guesses = torch.stack([log_probs(audio(stem)) for stem in stems])
        emission = torch.logsumexp(guesses, 0) - np.log(len(stems))
        flat, sure = viterbi(emission, [word for line in lines for word in line], vocab)
        return regroup(flat, lines), regroup(sure, lines)

    return align
