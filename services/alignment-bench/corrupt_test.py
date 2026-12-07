import random

import pytest

from corrupt import KINDS, corrupt, repeated_block

LINES = [[f"w{i}", "x", "y", "z"] for i in range(20)]
OTHER = [["o1", "o2", "o3", "o4"]]


def test_repeated_block_finds_the_last_chorus() -> None:
    verse, chorus = [["v1"], ["v2"]], [["c1"], ["c2"], ["c3"]]
    verse2 = [["u1"], ["u2"]]
    assert repeated_block(verse + chorus + verse2 + chorus) == (7, 10)
    assert repeated_block(verse) is None


@pytest.mark.parametrize("kind", KINDS)
def test_every_kind_changes_the_lyrics_where_the_truth_says(kind: str) -> None:
    lines = LINES[:8] + LINES[2:5] + LINES[8:]  # lines 2–4 sung twice: a chorus
    bad, truth = corrupt(lines, kind, random.Random(1), OTHER)
    assert bad != lines
    if truth["missing"]:
        first, end = truth["missing"]
        assert bad == lines[:first] + lines[end:]
    for i in truth["lines"]:
        assert bad[i] != lines[i]
