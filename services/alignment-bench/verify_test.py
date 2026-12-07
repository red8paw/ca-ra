from verify import lines_to_check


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
