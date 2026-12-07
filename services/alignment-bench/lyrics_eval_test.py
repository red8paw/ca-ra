from lyrics_eval import MORE_WORDS, line_reports

LINES = [["một", "hai", "ba"], ["bốn", "năm", "sáu"]]
SURES = [[1.0] * 3, [1.0] * 3]


def test_a_line_stretched_over_words_it_lacks_is_reported_missing() -> None:
    # Line 1 is placed over 3 s to 20 s, where a missing chorus is sung after it.
    timings = [[(0.0, 0.5), (1.0, 1.5), (2.0, 2.5)], [(3.0, 3.5), (4.0, 4.5), (19.0, 20.0)]]
    heard = [(word, float(n)) for n, word in enumerate(["một", "hai", "ba", "bốn", "năm"])]
    heard += [("trăng", 5.0 + n) for n in range(MORE_WORDS)] + [("sáu", 19.0)]
    reports, _ = line_reports({"language": "vi"}, LINES, timings, SURES, {"vocals": heard}, 0.5, None)
    missing = [r for r in reports if r["line"] is None]
    assert [r["after"] for r in missing] == [1]
    assert all(r["line"] != 0 for r in reports)


def test_right_lyrics_give_no_report() -> None:
    timings = [[(0.0, 0.5), (1.0, 1.5), (2.0, 2.5)], [(3.0, 3.5), (4.0, 4.5), (5.0, 5.5)]]
    heard = [(word, float(n)) for n, word in enumerate(["một", "hai", "ba", "bốn", "năm", "sáu"])]
    assert line_reports({"language": "vi"}, LINES, timings, SURES, {"vocals": heard}, 0.5, None)[0] == []
