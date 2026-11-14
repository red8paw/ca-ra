import pytest

from align import drop_last_words, failed_word_count


@pytest.mark.parametrize(
    ("messages", "count"),
    [
        (["Failed to align the last 2/354 words after 03:54.256."], 2),
        (["something else"], 3),
        ([], 3),
    ],
)
def test_failed_word_count(messages, count):
    assert failed_word_count(messages) == count


@pytest.mark.parametrize(
    ("count", "expected"),
    [
        (1, "a b\nc d\ne"),
        (2, "a b\nc d"),
        (3, "a b\nc"),
        (9, ""),
    ],
)
def test_drop_last_words_keeps_the_line_breaks(count, expected):
    assert drop_last_words("a b\nc d\ne f\n", count) == expected
