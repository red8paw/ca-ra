import numpy as np
import pytest

from align import voiced_frames
from score import (
    parse_lrc,
    pileup_words,
    reference_starts,
    score_song,
    silent_words,
    summary,
)
from text import lyric_lines


def test_parse_lrc_skips_empty_lines_and_fixes_lookalikes() -> None:
    lrc = "[00:16.64] Em ngày em\n[00:20.00]\n[01:02.5]Gửi mâу mang"
    assert parse_lrc(lrc) == [(16.64, ["Em", "ngày", "em"]), (62.5, ["Gửi", "mây", "mang"])]


def test_parse_lrc_unsynced_is_no_reference() -> None:
    assert parse_lrc("[00:00.00]Anh thấy\n[00:00.00]Chưa có") == []


def test_reference_starts_ignores_line_breaks() -> None:
    reference = [(1.0, ["a", "b"]), (2.0, ["c"]), (3.0, ["d", "e"])]
    lines = lyric_lines("a b c\nd e")
    assert reference_starts(reference, lines) == [(1.0, 0), (2.0, 2), (3.0, 3)]


def test_reference_starts_skips_a_line_missing_from_the_lyrics() -> None:
    reference = [(1.0, ["a", "b"]), (2.0, ["x", "y"]), (3.0, ["c"])]
    assert reference_starts(reference, [["a", "b"], ["c"]]) == [(1.0, 0), (3.0, 2)]


def test_pileup_words_counts_runs_of_four_or_more_squeezed_starts() -> None:
    squeezed = [(10 + i * 0.05, 10.5) for i in range(4)]  # 4 starts 50 ms apart
    three = [(20 + i * 0.05, 20.5) for i in range(3)]
    spread = [(30.0, 30.01), (30.3, 30.31), (30.6, 30.61), (30.9, 30.91)]  # short but spread out
    assert pileup_words(squeezed + [None] + three + spread) == 4


def test_voiced_and_silent_words() -> None:
    rate = 16000
    audio = np.zeros(2 * rate, dtype=np.float32)
    audio[rate:] = np.sin(np.arange(rate) / 5)  # silence, then one second of voice
    voiced = voiced_frames(audio, rate)
    assert not voiced[:50].any() and voiced[50:].all()
    assert silent_words([(0.2, 0.6), (1.2, 1.6), (0.9, 1.5), None], voiced) == 1


def test_score_song_and_summary() -> None:
    reference = [(1.0, ["a"]), (5.0, ["b"]), (9.0, ["c"]), (12.0, ["d"])]
    lines = [["a"], ["b"], ["c"], ["d"]]
    # 0.8 s late on the whole song (the reference's offset), and one line 3 s off
    timings = [[(1.8, 2.0)], [(5.8, 6.0)], [(12.8, 13.0)], [None]]
    voiced = np.ones(800, dtype=bool)
    song = score_song(reference, lines, timings, voiced)
    assert song["offset"] == pytest.approx(0.8)
    assert song["errors"][:3] == pytest.approx([0.0, 0.0, 3.0])
    assert song["errors"][3] is None
    row = summary([song])
    assert row["hit@0.3"] == pytest.approx(2 / 4)
    assert row["lost"] == pytest.approx(2 / 4)
    assert row["big offsets"] == 1
    assert row["clean songs"] == 0
    assert row["last line"] == 0
    assert row["untimed"] == pytest.approx(1 / 4)


def test_score_song_refuses_missing_words() -> None:
    with pytest.raises(AssertionError):
        score_song([], [["a", "b"]], [[(0.0, 1.0)]], np.ones(10, dtype=bool))


def test_word_truth_is_scored_with_no_offset() -> None:
    lines = [["a", "b"], ["c"]]
    timings = [[(1.1, 1.5), (2.0, 2.5)], [None]]
    truth = [(1.0, 1.5), (1.5, 2.0), (3.0, 3.5)]
    song = score_song([], lines, timings, np.ones(200, dtype=bool), truth=truth)
    assert song["word errors"][:2] == pytest.approx([0.1, 0.5])
    row = summary([song])
    assert row["AAE"] == pytest.approx((0.1 + 0.5 + 10.0) / 3)  # untimed: 10 s
    assert row["PCO"] == pytest.approx(1 / 3)
