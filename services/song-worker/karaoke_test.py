import pytest

from api import Song
from karaoke import BadAlignment, convert

song = Song(
    id="s1",
    youtube_video_id="gq5rusq-u2s",
    title="T",
    artist="A",
    language="vi",
    duration_seconds=200,
    lyrics="một hai\nba",
)


def word(text: str, start: float, end: float) -> dict:
    return {"word": text, "start": start, "end": end}


def segment(text: str, *words: dict) -> dict:
    starts = [w["start"] for w in words] or [0]
    ends = [w["end"] for w in words] or [0]
    return {"text": text, "start": min(starts), "end": max(ends), "words": list(words)}


good = {
    "segments": [
        segment(" một hai", word(" một", 1.00049, 1.5), word(" hai", 1.5, 2.0)),
        segment(" ba", word(" ba", 5.0, 5.5)),
    ],
    "nonspeech_sections": [{"start": 2.0, "end": 5.0}, {"start": 5.5, "end": 6.0}],
}


def test_converts_to_flat_words_and_lines():
    result = convert(good, song)

    assert result["words"] == [
        {"text": "một", "start": 1.0, "end": 1.5, "lineIndex": 0, "wordIndex": 0},
        {"text": "hai", "start": 1.5, "end": 2.0, "lineIndex": 0, "wordIndex": 1},
        {"text": "ba", "start": 5.0, "end": 5.5, "lineIndex": 1, "wordIndex": 0},
    ]
    assert result["lines"] == [
        {"text": "một hai", "start": 1.0, "end": 2.0, "wordStartIndex": 0, "wordEndIndex": 1},
        {"text": "ba", "start": 5.0, "end": 5.5, "wordStartIndex": 2, "wordEndIndex": 2},
    ]
    assert result["breaks"] == [{"start": 2.0, "end": 5.0}]
    assert result["version"] == "2.0"
    assert result["metadata"]["duration"] == 200.0


def test_skips_a_line_without_words():
    aligned = {"segments": [good["segments"][0], segment(" ..."), good["segments"][1]]}

    result = convert(aligned, song)

    assert [line["text"] for line in result["lines"]] == ["một hai", "ba"]
    assert result["words"][2]["lineIndex"] == 1


@pytest.mark.parametrize(
    ("case", "segments", "lyrics", "message"),
    [
        ("no words", [segment(" ...")], "một", "no words"),
        (
            "line breaks lost",
            [segment(" một hai ba", word("một", 1, 2), word("hai", 2, 3), word("ba", 3, 4))],
            "một hai\nba",
            "lost the line breaks",
        ),
        (
            "too many words dropped",
            [segment(" một", word("một", 1, 2)), segment(" hai", word("hai", 2, 3))],
            "một\nhai\nba bốn năm",
            "Only 2 of 5 words",
        ),
        (
            "lines out of order",
            [segment(" một", word("một", 5, 6)), segment(" hai", word("hai", 1, 2))],
            "một\nhai",
            "not in time order",
        ),
    ],
)
def test_rejects_a_bad_alignment(case, segments, lyrics, message):
    with pytest.raises(BadAlignment, match=message):
        convert({"segments": segments}, song.model_copy(update={"lyrics": lyrics}))


def test_accepts_a_few_dropped_last_words():
    lyrics = "\n".join(["một hai ba bốn năm"] * 2)
    words = [word(w, i, i + 1) for i, w in enumerate("một hai ba bốn năm một hai ba bốn".split())]
    aligned = {"segments": [segment(" a", *words[:5]), segment(" b", *words[5:])]}

    assert len(convert(aligned, song.model_copy(update={"lyrics": lyrics}))["words"]) == 9


def test_drops_the_unaligned_ending_and_its_text():
    # stable-ts puts the words it couldn't align at the end of the song (200 s), with no duration.
    first = [word(f" a{i}", i, i + 1) for i in range(10)]
    second = [word(f" b{i}", 20 + i, 21 + i) for i in range(9)]
    aligned = {
        "segments": [
            segment(" a0 … a9", *first),
            segment(" b0 … b9", *second, word(" b9", 200.0, 200.0)),
            segment(" c", word(" c", 200.0, 200.0)),
        ]
    }
    lyrics = "\n".join(
        [" ".join(f"a{i}" for i in range(10)), " ".join(f"b{i}" for i in range(10)), "c"]
    )

    result = convert(aligned, song.model_copy(update={"lyrics": lyrics}))

    assert [line["text"] for line in result["lines"]][1:] == ["b0 b1 b2 b3 b4 b5 b6 b7 b8"]
    assert result["lines"][1]["end"] == 29.0
    assert len(result["words"]) == 19


def test_keeps_a_word_with_no_duration_before_the_ending():
    aligned = {
        "segments": [
            segment(" một hai", word(" một", 1.0, 1.0), word(" hai", 1.5, 2.0)),
            segment(" ba", word(" ba", 5.0, 5.5)),
        ]
    }

    assert len(convert(aligned, song)["words"]) == 3
