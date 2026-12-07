import pytest

from text import is_interjection, is_vietnamese, key, language, retime


@pytest.mark.parametrize(("word", "expected"), [("Đừng,", "đừng"), ("La-la", "lala"), ("Ϲủa", "của")])
def test_key(word: str, expected: str) -> None:
    assert key(word) == expected


def test_retime_matches_words_split_another_way() -> None:
    lines = [["La-la", "em"], ["đi"]]
    timed = [(" La", 1.0, 1.2), ("-la", 1.2, 1.4), (" em", 1.5, 2.0), (" đi", 3.0, 3.0)]
    assert retime(timed, lines) == [[(1.0, 1.4), (1.5, 2.0)], [None]]


@pytest.mark.parametrize(
    ("word", "expected"),
    [("La-la-la-la,", True), ("Hoh", True), ("(oh", True), ("Lan", False), ("-", False)],
)
def test_is_interjection(word: str, expected: bool) -> None:
    assert is_interjection(word) is expected


@pytest.mark.parametrize(
    ("word", "expected"),
    [("đường", True), ("Nguyễn", True), ("khuya", True), ("gì", True), ("love", False), ("Okay", False), ("D-O-M-I-C", False)],
)
def test_is_vietnamese(word: str, expected: bool) -> None:
    assert is_vietnamese(word) is expected


def test_language() -> None:
    assert language([["Em", "ơi", "lâu", "đài"], ["I", "love", "you"]]) == "vi"
    assert language([["lay", "awake", "at", "night"]]) == "en"
