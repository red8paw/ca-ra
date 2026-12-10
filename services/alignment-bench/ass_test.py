from pathlib import Path

from ass import clock, karaoke_folders, karaoke_lines, to_ass


def test_clock() -> None:
    assert clock(3723.456) == "1:02:03.46"


def test_to_ass_waits_then_fills_each_word() -> None:
    lines = [
        [{"word": "Có", "start": 2.0, "end": 2.5}, {"word": "người", "start": 3.0, "end": 3.2}],
        [{"word": "hỏi", "start": 3.5, "end": 4.0}],
    ]
    events = to_ass(lines).splitlines()[-2:]
    assert events[0] == r"Dialogue: 0,0:00:01.00,0:00:03.20,Default,,0,0,0,,{\k100}{\kf50}Có {\k50}{\kf20}người"
    # the second line shows when the first ends, not 1 s before its word
    assert events[1] == r"Dialogue: 0,0:00:03.20,0:00:04.00,Default,,0,0,0,,{\k30}{\kf50}hỏi"


def test_karaoke_lines_groups_words_by_line() -> None:
    karaoke = {
        "words": [
            {"text": "Có", "start": 2.0, "end": 2.5},
            {"text": "người", "start": 3.0, "end": 3.2},
            {"text": "hỏi", "start": 3.5, "end": 4.0},
        ],
        "lines": [{"wordStartIndex": 0, "wordEndIndex": 1}, {"wordStartIndex": 2, "wordEndIndex": 2}],
    }
    assert karaoke_lines(karaoke) == [
        [{"word": "Có", "start": 2.0, "end": 2.5}, {"word": "người", "start": 3.0, "end": 3.2}],
        [{"word": "hỏi", "start": 3.5, "end": 4.0}],
    ]


def test_karaoke_folders_takes_a_song_or_every_song_in_a_folder(tmp_path: Path) -> None:
    for song in ("A", "B", "C"):
        (tmp_path / song).mkdir()
    for song in ("A", "C"):
        (tmp_path / song / "karaoke.json").write_text("{}", encoding="utf-8")
    assert karaoke_folders([tmp_path]) == [tmp_path / "A", tmp_path / "C"]
    assert karaoke_folders([tmp_path / "C", tmp_path / "B"]) == [tmp_path / "C"]
