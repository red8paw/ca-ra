"""CTC forced alignment over the whole song with a wav2vec2 model (MODELS). One Viterbi path for the
whole song, not 30 s windows: every word gets a time, in order, and a long silence is just blank
frames. The Vietnamese model: nguyenvulebinh/lyric-alignment (Zalo AI 2022, ~1,500 h of songs)."""

import hashlib
import unicodedata
from dataclasses import dataclass
from pathlib import Path

import numpy as np

from text import clean, regroup

RATE = 16000
FRAME = 320  # samples per output frame: 20 ms, the same for every wav2vec2 model here
# A model sees 30 s at a time (attention over a whole song doesn't fit in 8 GB), with 1 s of context on
# each side so a chunk's edges aren't guessed from half a word.
CHUNK, CONTEXT = 30 * RATE, RATE
ONSET_GAP_SECONDS = 0.5
# Every model's guesses per song and stem, so an experiment runs again without the GPU.
EMISSIONS = Path(__file__).parent.parent / "cache" / "emissions"

# The acoustic models: Vietnamese songs; English read speech (LibriSpeech 960 h, WhisperX's English
# aligner); MMS, read speech in 1,130 languages, made for forced alignment (unaccented letters only).
MODELS = ("vi", "en", "mms")


@dataclass
class Tokens:
    letters: dict[str, int]  # letter → token id, as the model writes it
    blank: int
    separator: int | None  # the word separator token, if the model has one
    upper: bool = False
    unaccented: bool = False

    def spell(self, word: str) -> list[int]:
        text = clean(word).lower()
        if self.unaccented:
            text = unaccent(text)
        if self.upper:
            text = text.upper()
        return [self.letters[ch] for ch in text if ch in self.letters]


def unaccent(text: str) -> str:
    """Vietnamese letters to plain a–z, for the models that only know those: "đường" → "duong"."""
    text = text.replace("đ", "d").replace("Đ", "D")
    return "".join(ch for ch in unicodedata.normalize("NFD", text) if not unicodedata.combining(ch))


def load_vi():
    import torch
    from huggingface_hub import hf_hub_download
    from torch import nn
    from transformers import Wav2Vec2CTCTokenizer, Wav2Vec2ForCTC

    name = "nguyenvulebinh/lyric-alignment"
    model = Wav2Vec2ForCTC.from_pretrained(name).half().cuda().eval()
    # The checkpoint has a head that transformers doesn't know (model_handling.py in the author's
    # GitHub repo): 3 × (Linear, BatchNorm, LeakyReLU) between the encoder and lm_head.
    state = torch.load(hf_hub_download(name, "pytorch_model.bin"), "cpu", weights_only=True)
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
    # BatchNorm1d reads (frames, features): one song at a time, so the batch dimension goes and comes back.
    return lambda x: model.lm_head(head(model.wav2vec2(x).last_hidden_state[0]))[None]


def load_torchaudio(bundle, made_for_alignment: bool = False):
    model = bundle.get_model(with_star=False) if made_for_alignment else bundle.get_model()
    model = model.half().cuda().eval()
    return lambda x: model(x)[0]


def tokens(name: str) -> Tokens:
    if name == "vi":
        from transformers import Wav2Vec2CTCTokenizer

        vocab = Wav2Vec2CTCTokenizer.from_pretrained("nguyenvulebinh/lyric-alignment").get_vocab()
        letters = {k: v for k, v in vocab.items() if len(k) == 1 and k != "|"}
        return Tokens(letters, vocab["<pad>"], vocab["|"])
    import torchaudio

    if name == "en":
        labels = torchaudio.pipelines.WAV2VEC2_ASR_LARGE_LV60K_960H.get_labels()
        letters = {k: i for i, k in enumerate(labels) if k not in "-|"}
        return Tokens(letters, labels.index("-"), labels.index("|"), upper=True, unaccented=True)
    labels = torchaudio.pipelines.MMS_FA.get_labels(star=None)
    letters = {k: i for i, k in enumerate(labels) if k != "-"}
    return Tokens(letters, labels.index("-"), None, unaccented=True)


def load_model(name: str = "vi"):
    """log_probs(audio) → (frames, tokens) tensor, and the model's Tokens. The network loads on the
    first audio that isn't in the emission cache."""
    import torch

    network = None

    def forward(audio: np.ndarray) -> "torch.Tensor":
        nonlocal network
        if network is None:
            import torchaudio

            network = {
                "vi": load_vi,
                "en": lambda: load_torchaudio(torchaudio.pipelines.WAV2VEC2_ASR_LARGE_LV60K_960H),
                "mms": lambda: load_torchaudio(torchaudio.pipelines.MMS_FA, made_for_alignment=True),
            }[name]()
        out = []
        with torch.inference_mode():
            for start in range(0, len(audio), CHUNK):
                lo, hi = max(0, start - CONTEXT), min(len(audio), start + CHUNK + CONTEXT)
                x = torch.from_numpy(audio[lo:hi])
                x = (x - x.mean()) / (x.std() + 1e-7)  # the feature extractor's do_normalize
                logits = network(x[None].half().cuda())[0].float()
                skip = (start - lo) // FRAME
                out.append(logits[skip : skip + (min(start + CHUNK, len(audio)) - start) // FRAME])
        return torch.log_softmax(torch.cat(out), -1).cpu()

    def log_probs(audio: np.ndarray) -> "torch.Tensor":
        file = EMISSIONS / name / f"{hashlib.blake2b(audio.tobytes(), digest_size=16).hexdigest()}.npy"
        if not file.is_file():
            file.parent.mkdir(parents=True, exist_ok=True)
            np.save(file, forward(audio).numpy().astype(np.float16))
        return torch.from_numpy(np.load(file).astype(np.float32))

    return log_probs, tokens(name)


def viterbi(emission, words: list[str], tokens: Tokens) -> tuple[list, list]:
    """(start, end) per word from one forced-alignment path; None for a word with no letter the
    model knows ("200", "-"). Also each word's confidence: how sure the model is of its letters where
    the path put them (0–1)."""
    import torch
    import torchaudio.functional as F

    targets, owners = [], []
    for index, word in enumerate(words):
        ids = tokens.spell(word)
        if not ids:
            continue
        if targets and tokens.separator is not None:
            targets.append(tokens.separator)
            owners.append(None)
        targets += ids
        owners += [index] * len(ids)
    path, scores = F.forced_align(emission[None], torch.tensor([targets]), blank=tokens.blank)
    spans = F.merge_tokens(path[0], scores[0].exp(), blank=tokens.blank)
    letters: list[list] = [[] for _ in words]
    for span, token, index in zip(spans, targets, owners, strict=True):
        if index is not None:
            letters[index].append((token, span.start * FRAME / RATE, span.end * FRAME / RATE, span.score))
    vowels = {i for letter, i in tokens.letters.items() if is_vowel(letter.lower())}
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


def hush(emission, quiet: np.ndarray, blank: int, penalty: float):
    """Every letter `penalty` (log) less likely in the quiet frames (one bool per frame), so a word goes
    into a break only if nothing fits better."""
    import torch

    quiet = torch.as_tensor(quiet[: len(emission)])
    letters = torch.arange(emission.shape[1]) != blank
    hushed = emission.clone()
    hushed[: len(quiet)][quiet[:, None] & letters[None, :]] -= penalty
    return hushed


def load(stems: tuple[str, ...] = ("vocals",), model: str = "vi", silence: float = 0.0):
    """Aligns on the average of the model's guesses over these stems. silence: the hush() penalty where
    the vocals stem is silent (score.voiced_frames); 0: off."""
    import torch

    from score import voiced_frames

    log_probs, tokens = load_model(model)

    def align(audio, lines: list[list[str]]) -> list[list]:
        guesses = torch.stack([log_probs(audio(stem)) for stem in stems])
        emission = torch.logsumexp(guesses, 0) - np.log(len(stems))
        if silence:
            emission = hush(emission, ~voiced_frames(audio("vocals"), RATE), tokens.blank, silence)
        flat, sure = viterbi(emission, [word for line in lines for word in line], tokens)
        return regroup(flat, lines), regroup(sure, lines)

    return align
