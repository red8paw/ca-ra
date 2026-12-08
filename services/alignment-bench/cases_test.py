"""Fixed cases from the real songs, per step: a change to a rule shows at once what it breaks. They read
the local caches (the models' output, results/, the tags), which aren't in git: skipped without them.
After a change to steps 3 to 5, run `python bench.py run` first: step 5's cases read its results.
Claude's part of step 2 isn't here (a call per song): `python lyrics_eval.py claude` measures it."""

from bisect import bisect_right
from functools import cache

import pytest

import bench
import lyrics_check
from lyrics_eval import FIXED, tag_lyrics
from score import is_lost, reference_starts
from verify import lines_to_check

pytestmark = pytest.mark.skipif(
    not (bench.LIBRARY / "songs.json").is_file() or not bench.RESULTS.is_dir(),
    reason="no song library or bench results (git-ignored)",
)

# Right lyrics that the code check doesn't report today.
CLEAN = [
    # 04 - Em Gái Mưa
    "QMFME2228983",
    # 06 - Mất Kết Nối
    "VNA2F2403043",
    # 07 - Cắt Đôi Nỗi Sầu
    "QZYHM2362070",
    # 08 - Duyên Phận
    "QM48F1047301",
    # 13 - Sau Tất Cả
    "VNA0M1946064",
    # 16 - Hoa Nở Không Màu
    "VNA0M1907734",
    "Lower_Loveday_-_Is_It_Right_",
]
# Lost lines step 5 doesn't flag today: (song, line). 65's is the stranded first word (handoff topic 5);
# Color Out's are in a song with other flagged lines, so a person sees it anyway.
UNFLAGGED = {
    # 65 - Ước Gì
    ("FR2X42071945", 41),
    ("Color_Out_-_Falling_Star", 6),
    ("Color_Out_-_Falling_Star", 15),
}


@cache
def by_id() -> dict[str, dict]:
    return {song["id"]: song for song in bench.songs()}


def code_check(song: dict, lines: list[list[str]]) -> list[dict]:
    return lyrics_check.check(lambda stem: bench.audio(song, stem), lines, song["language"], ask_claude=False)


@pytest.mark.parametrize("song_id", [*bench.BAD_LYRICS, *FIXED])
def test_step2_reports_real_bad_lyrics(song_id: str) -> None:
    song = by_id()[song_id]
    lines = tag_lyrics(song) if song_id in FIXED else bench.lyrics(song)
    if not lines:
        pytest.skip("the .flac moved and its tags were never read")
    assert code_check(song, lines)


@pytest.mark.parametrize("song_id", CLEAN)
def test_step2_keeps_right_lyrics_clean(song_id: str) -> None:
    song = by_id()[song_id]
    assert code_check(song, bench.lyrics(song)) == []


def lost_lines() -> list[tuple[str, int, bool]]:
    """(song, line, flagged by step 5) per lost line of the songs with right lyrics, from their last run."""
    out = []
    for song, score in bench.scored():
        lines, timings, _, sure = bench.load_result(song)
        flagged = set(lines_to_check(timings, sure))
        firsts = [sum(len(line) for line in lines[:i]) for i in range(len(lines))]
        starts = reference_starts(bench.reference(song), lines)
        for (_, word), error in zip(starts, score["errors"], strict=True):
            if is_lost(error):
                line = bisect_right(firsts, word) - 1
                out.append((song["id"], line, line in flagged))
    return out


def test_step5_flags_every_lost_line_but_the_known_ones() -> None:
    lost = lost_lines()
    assert lost, "no lost line at all: the results or references are missing"
    assert {(song, line) for song, line, flagged in lost if not flagged} <= UNFLAGGED
