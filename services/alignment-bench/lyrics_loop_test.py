import pytest

import lyrics_check
import lyrics_loop
from lyrics_loop import bad_words, changes, clean_share, clean_version, is_clean, parse_reply, pick, unique


def test_clean_version_drops_backing_vocals_and_lrc_times() -> None:
    text = "[00:19.90] Anh sẽ vì em (vì em)\n(Oh baby)\n\nLàm thơ tình ái [x2]"
    assert clean_version(text) == [["Anh", "sẽ", "vì", "em"], ["Làm", "thơ", "tình", "ái"]]


def test_unique_keeps_one_version_per_words() -> None:
    versions = [
        {"name": "tag", "text": "Anh sẽ vì em,\nlàm thơ"},
        {"name": "same words, other lines", "text": "Anh sẽ vì em làm thơ."},
        {"name": "only backing", "text": "(oh oh)"},
        {"name": "other", "text": "Anh sẽ vì em"},
        {"name": "Japanese", "text": "忘れかけていた あの冬 love"},
        {"name": "Korean", "text": "미안해요 미안해요"},
    ]
    assert [v["name"] for v in unique(versions)] == ["tag", "other"]


def test_clean_share_counts_reports_against_lines() -> None:
    assert clean_share([["a"]] * 4, [{"line": 0}]) == 0.75


def version(name: str, share: float, own: bool, status: str = "ok") -> dict:
    return {"name": name, "share": share, "own": own, "status": status}


@pytest.mark.parametrize(
    ("own", "others", "start", "pool"),
    [
        # the own versions are fine: other singers stay out, even when better
        ([version("a", 0.8, True), version("b", 0.9, True)], [version("x", 1.0, False)], "b", ["a", "b"]),
        # the own versions are broken (A to Z, another song): other singers join
        ([version("a", -0.1, True)], [version("x", 0.9, False)], "x", ["a", "x"]),
        # a tie: verify ok, then the singer's own version wins
        ([version("a", 0.3, True)], [version("x", 0.3, False)], "a", ["a", "x"]),
        ([version("a", 0.9, True, "check"), version("b", 0.9, True)], [], "b", ["a", "b"]),
    ],
)
def test_pick(own: list[dict], others: list[dict], start: str, pool: list[str]) -> None:
    chosen, allowed = pick(own, others)
    assert (chosen["name"], [v["name"] for v in allowed]) == (start, pool)


def test_bad_words_allows_the_versions_words_and_sounds() -> None:
    allowed = {"anh", "yêu", "em"}
    assert bad_words([["Anh", "yêu", "em,"], ["Oh-oh"], ["Woah"]], allowed) == []
    assert bad_words([["Anh", "thương", "em"]], allowed) == ["thương"]


def test_parse_reply_reads_the_json_in_the_answer() -> None:
    assert parse_reply('Here: {"verdict": "done", "changes": ""} ok')["verdict"] == "done"
    with pytest.raises(ValueError):
        parse_reply('{"verdict": "maybe"}')
    with pytest.raises(ValueError):
        parse_reply("no json")


def lines(text: str) -> list[list[str]]:
    return [line.split() for line in text.split("/")]


@pytest.mark.parametrize(
    ("before", "after", "kinds"),
    [
        ("a b / c d", "a b c d", ["line breaks"]),
        ("Ooh-ooh-ooh / c d", "Ooh ooh ooh / c d", []),
        ("dừng lại đi / c d", "ngừng lại đi / c d", ["words changed"]),
        ("a b / c d", "a b / c d / a b", ["repeat added"]),
        ("a b / c d / a b", "a b / c d", ["repeat removed"]),
        ("a b / c d", "a b / Oh oh / c d", ["sound added"]),
        ("a b / Hoh / c d", "a b / c d", ["sound removed"]),
        ("a b / c d", "a b", ["line removed"]),
        ("a b", "x y z / a b", ["line added"]),
        ("a b / c d / e f", "c d / e f / a b", ["line moved", "line moved"]),
    ],
)
def test_changes_names_each_kind(before: str, after: str, kinds: list[str]) -> None:
    assert [c["kind"] for c in changes(lines(before), lines(after))] == kinds


def test_changes_lists_the_swapped_words() -> None:
    [change] = changes(lines("Dừng lại đi em"), lines("Ngừng lại đi em"))
    assert change == {
        "kind": "words changed",
        "at": 1,
        "from": ["Dừng lại đi em"],
        "to": ["Ngừng lại đi em"],
        "words": ["dừng → ngừng"],
    }


@pytest.mark.parametrize(
    ("status", "share", "clean"),
    [("ok", 1.0, True), ("ok", 0.98, False), ("check", 1.0, False)],
)
def test_is_clean_needs_verify_ok_and_no_report(status: str, share: float, clean: bool) -> None:
    assert is_clean({"status": status, "share": share}) is clean


def test_find_skips_claude_on_a_clean_start(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(lyrics_check, "check", lambda audio, lines, language, ask_claude: [])
    monkeypatch.setattr(lyrics_loop, "ask_claude", lambda prompt: pytest.fail("Claude was called"))
    versions = {"own": [{"name": "the file tag", "text": "Anh sẽ vì em (oh)\nLàm thơ tình ái"}], "others": []}
    done = lyrics_loop.find(None, versions, {}, lambda audio, lines: {"status": "ok", "check": []})
    assert done["verdict"] == "done" and done["skipped"] == "clean start"
    assert done["lyrics"] == "Anh sẽ vì em\nLàm thơ tình ái\n"
    assert done["before"] == done["after"] == {"status": "ok", "check": 0, "share": 1.0, "lines": 2}


def test_find_with_claude_off_keeps_the_best_version_for_later(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(lyrics_check, "check", lambda audio, lines, language, ask_claude: [])
    monkeypatch.setattr(lyrics_loop, "ask_claude", lambda prompt: pytest.fail("Claude was called"))
    versions = {"own": [{"name": "the file tag", "text": "Anh sẽ vì em\nLàm thơ tình ái"}], "others": []}
    done = lyrics_loop.find(None, versions, {}, lambda audio, lines: {"status": "check", "check": [1]}, claude=False)
    assert done["verdict"] == "claude off" and done["lyrics"] == "Anh sẽ vì em\nLàm thơ tình ái\n"
    assert done["rounds"] == [] and done["tokens"] == {"input": 0, "output": 0}
