import pytest

from text import key, retime


@pytest.mark.parametrize(("word", "expected"), [("Đừng,", "đừng"), ("La-la", "lala"), ("Ϲủa", "của")])
def test_key(word: str, expected: str) -> None:
    assert key(word) == expected


def test_retime_matches_words_split_another_way() -> None:
    lines = [["La-la", "em"], ["đi"]]
    timed = [(" La", 1.0, 1.2), ("-la", 1.2, 1.4), (" em", 1.5, 2.0), (" đi", 3.0, 3.0)]
    assert retime(timed, lines) == [[(1.0, 1.4), (1.5, 2.0)], [None]]
