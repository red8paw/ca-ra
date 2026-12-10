from lyrics_changes import report


def test_report_counts_each_kind_and_the_words_changed_most() -> None:
    log = {"verdict": "done", "start": "the file tag", "rounds": []}
    logs = [
        ({"id": "X1", "title": "Song 1"}, log | {"start_lyrics": "Dừng lại\nEm ơi", "lyrics": "Ngừng lại\nEm ơi\nEm ơi"}),
        ({"id": "X2", "title": "Song 2"}, log | {"start_lyrics": "Dừng lại", "lyrics": "Ngừng lại"}),
    ]
    logs[0][1]["rounds"] = [{"round": 1, "changes": "Added the repeat."}]
    text = report(logs)
    assert "| words changed | 2 | 2 |" in text
    assert "| repeat added | 1 | 1 |" in text
    assert "- dừng → ngừng: 2" in text
    assert "- Song 1 (X1), line 3: Em ơi" in text
    assert "  - Round 1: Added the repeat." in text
