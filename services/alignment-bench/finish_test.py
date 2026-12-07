import numpy as np

from finish import fill_untimed, stretch_ends


def test_fill_untimed_shares_the_gap() -> None:
    flat = [(1.0, 1.2), None, None, (2.2, 2.5), None]
    expected = [(1.0, 1.2), (1.2, 1.7), (1.7, 2.2), (2.2, 2.5), (2.5, 2.8)]
    assert np.allclose(fill_untimed(flat), expected)


def test_stretch_ends_follows_the_voice_up_to_the_next_word() -> None:
    voiced = np.zeros(200, dtype=bool)
    voiced[50:90] = True  # voice from 1.0 to 1.8 s
    voiced[100:200] = True
    flat = [(1.0, 1.1), (2.0, 2.1), (2.5, 2.6)]
    assert np.allclose(stretch_ends(flat, voiced), [(1.0, 1.8), (2.0, 2.5), (2.5, 4.0)])
