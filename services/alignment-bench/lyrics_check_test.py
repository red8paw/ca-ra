import pytest

from lyrics_check import MORE_WORDS, compare, heard_words, line_reports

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


LINES = [["một", "hai", "ba"], ["bốn", "năm", "sáu"]]
SURES = [[1.0] * 3, [1.0] * 3]


def test_a_line_stretched_over_words_it_lacks_is_reported_missing() -> None:
    # Line 1 is placed over 3 s to 20 s, where a missing chorus is sung after it.
    timings = [[(0.0, 0.5), (1.0, 1.5), (2.0, 2.5)], [(3.0, 3.5), (4.0, 4.5), (19.0, 20.0)]]
    heard = [(word, float(n)) for n, word in enumerate(["một", "hai", "ba", "bốn", "năm"])]
    heard += [("trăng", 5.0 + n) for n in range(MORE_WORDS)] + [("sáu", 19.0)]
    reports, _ = line_reports(LINES, timings, SURES, {"vocals": heard}, "vi")
    missing = [r for r in reports if r["line"] is None]
    assert [r["after"] for r in missing] == [1]
    assert all(r["line"] != 0 for r in reports)


def test_right_lyrics_give_no_report() -> None:
    timings = [[(0.0, 0.5), (1.0, 1.5), (2.0, 2.5)], [(3.0, 3.5), (4.0, 4.5), (5.0, 5.5)]]
    heard = [(word, float(n)) for n, word in enumerate(["một", "hai", "ba", "bốn", "năm", "sáu"])]
    assert line_reports(LINES, timings, SURES, {"vocals": heard}, "vi")[0] == []
