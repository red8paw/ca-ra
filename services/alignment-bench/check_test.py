import pytest

from check import compare, heard_words, lines_to_check

TOKENS = {0: "|", 1: "e", 2: "m", 3: "a", 4: "n", 5: "h"}
BLANK = 9


def test_heard_words_merges_repeats_and_splits_on_the_separator() -> None:
    best = [BLANK, 1, 1, 2, BLANK, 0, 3, 4, 4, BLANK, 4, 5, BLANK]  # "em|ann h"
    assert heard_words(best, TOKENS, BLANK, 0.02) == [("em", 0.02), ("annh", 0.12)]


def test_compare_by_time_finds_unsung_lines_and_missing_lyrics() -> None:
    lines = [["Em", "ơi"], ["Đ.K.:"], ["anh", "đi"]]
    timings = [[(0.0, 0.5), (0.5, 1.0)], [(1.0, 1.2)], [(5.0, 5.5), (5.5, 6.0)]]
    # Sung: "em ơi", then a part the lyrics lack (2–4 s), then "anh đi" heard without its space.
    heard = [("em", 0.0), ("ơi", 0.5)] + [(w, 2.0 + i * 0.5) for i, w in enumerate("la la la la".split())]
    heard += [("anhđi", 5.0)]
    result = compare(lines, timings, heard)
    assert result["lines"] == pytest.approx([1.0, 0.0, 1.0])
    assert result["extra"] == [(2.0, 4.0, "la la la la")]


def test_lines_to_check_flags_unsure_lines_and_cut_off_words() -> None:
    timings = [
        [(0.0, 0.5), (0.5, 1.0)],  # sure
        [(2.0, 2.5), (2.5, 3.0), None],  # unsure
        [None],  # untimed
        [(10.0, 10.5), (14.0, 14.5), (14.5, 15.0)],  # "Cảm" in the break, 3.5 s before its line
        [(20.0, 20.5), (23.0, 23.5)],  # a held note: the cut-off word is sure
    ]
    sure = [[0.9, 0.8], [0.1, 0.2, None], [None], [0.05, 0.9, 0.9], [0.9, 0.9]]
    assert lines_to_check(timings, sure) == [1, 2, 3]
