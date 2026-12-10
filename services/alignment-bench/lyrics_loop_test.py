import pytest

from lyrics_loop import bad_words, clean_share, clean_version, parse_reply, pick, unique


def test_clean_version_drops_backing_vocals_and_lrc_times() -> None:
    text = "[00:19.90] Anh sẽ vì em (vì em)\n(Oh baby)\n\nLàm thơ tình ái [x2]"
    assert clean_version(text) == [["Anh", "sẽ", "vì", "em"], ["Làm", "thơ", "tình", "ái"]]


def test_unique_keeps_one_version_per_words() -> None:
    versions = [
        {"name": "tag", "text": "Anh sẽ vì em,\nlàm thơ"},
        {"name": "same words, other lines", "text": "Anh sẽ vì em làm thơ."},
        {"name": "only backing", "text": "(oh oh)"},
        {"name": "other", "text": "Anh sẽ vì em"},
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
