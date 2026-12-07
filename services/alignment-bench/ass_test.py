from ass import clock, to_ass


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
