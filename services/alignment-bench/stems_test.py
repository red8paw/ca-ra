from stems import compare


def test_compare_counts_lines_near_the_reference_and_lists_the_lost_ones():
    got = compare([10.0, 20.0, 30.0, 40.0], [10.2, 20.4, 33.0, 39.0])
    assert got == {"n": 4, "within_03": 1, "within_05": 2, "lost": [2]}
