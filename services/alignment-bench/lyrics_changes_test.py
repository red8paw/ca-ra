from lyrics_changes import report


TWICE = "Ngừng lại\nEm ơi\nEm ơi"


def test_report_counts_each_kind_and_the_words_changed_most() -> None:
    log = {"verdict": "done", "start": "the file tag", "rounds": []}
    logs = [
        ({"id": "X1", "title": "Song 1"}, log | {"start_lyrics": "Dừng lại\nEm ơi", "lyrics": TWICE}),
        ({"id": "X2", "title": "Song 2"}, log | {"start_lyrics": "Dừng lại", "lyrics": "Ngừng lại"}),
    ]
    logs[0][1]["rounds"] = [{"round": 1, "changes": "Added the repeat."}]
    text = report(logs)
    assert "| words changed | 2 | 2 |" in text
    assert "| repeat added | 1 | 1 |" in text
    assert "- dừng → ngừng: 2" in text
    assert "- Song 1 (X1), line 3: Em ơi" in text
    assert "  - Round 1: Added the repeat." in text


def test_report_scores_the_alignment_before_and_after() -> None:
    before = {"status": "check", "check": 3, "share": 0.5, "lines": 10}
    after = {"status": "ok", "check": 0, "share": 1.0, "lines": 12}
    log = {"verdict": "done", "start": "the file tag", "rounds": [], "start_lyrics": "a", "lyrics": "a"}
    text = report([({"id": "X1", "title": "Song 1"}, log | {"before": before, "after": after})])
    assert "| Song 1 (X1) | check, 3 to check, 50% clean, 10 lines | ok, 0 to check, 100% clean, 12 lines |" in text
    total = "| **All 1 songs** | 0 ok, 3 to check, 50% clean on average | 1 ok, 0 to check, 100% clean on average |"
    assert total in text
