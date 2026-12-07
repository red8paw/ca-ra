import numpy as np
import torch

from solutions.ctc import Tokens, hush, is_vowel, word_timing

VOWELS = {1}  # token 1 is the vowel in these tests


def test_word_timing_starts_at_the_vowel_when_the_onset_is_far() -> None:
    # "Đã": the "Đ" (token 0) at 0 s, the "ã" (token 1) at 29.96 s
    assert word_timing([(0, 0.0, 0.02, 0.3), (1, 29.96, 29.98, 0.9)], VOWELS) == (29.96, 29.98)


def test_word_timing_keeps_a_held_vowel() -> None:
    # "Em" held: the "m" (token 2) comes 3 s after the vowel, which is fine
    assert word_timing([(1, 5.0, 5.1, 0.9), (2, 8.0, 8.1, 0.9)], VOWELS) == (5.0, 8.1)


def test_is_vowel() -> None:
    assert [is_vowel(letter) for letter in ["ư", "ỹ", "đ", "|", "<pad>"]] == [True, True, False, False, False]


def test_spell_per_model() -> None:
    vi = Tokens({"đ": 1, "ư": 2, "ờ": 3, "n": 4, "g": 5}, blank=0, separator=9)
    en = Tokens({"D": 1, "U": 2, "O": 3, "N": 4, "G": 5}, blank=0, separator=9, upper=True, unaccented=True)
    assert vi.spell("Đường,") == [1, 2, 3, 4, 5]
    assert en.spell("Đường,") == [1, 2, 3, 4, 5]


def test_hush_lowers_letters_in_quiet_frames_only() -> None:
    # 3 frames, token 0 the blank, token 1 a letter; the voicing covers 2 frames only
    hushed = hush(torch.zeros(3, 2), np.array([False, True]), blank=0, penalty=3.0)
    assert hushed.tolist() == [[0, 0], [0, -3], [0, 0]]
