import pytest

from karaoke_pack import codec_args, from_name, is_french, song_versions


@pytest.mark.parametrize(
    ("stem", "title", "artist"),
    [
        ("00001 Con Bướm Xuân - Hồ Quang Hiếu", "Con Bướm Xuân", "Hồ Quang Hiếu"),
        ("00008 Anh Hãy Về Đi - Trường Vũ  Mai Thiên Vân", "Anh Hãy Về Đi", "Trường Vũ;Mai Thiên Vân"),
        ("00019 I Dont Want To Miss A Thing - Nhạc Ngoại", "I Dont Want To Miss A Thing", None),
        ("00037 Bootie Call - All Saints - Nhạc Ngoại", "Bootie Call", "All Saints"),
        ("00039 So Much In Love - All 4 One - Nhac Ngoại", "So Much In Love", "All 4 One"),
        ("00020 JADED - Nhạc Ngoại", "JADED", None),
    ],
)
def test_from_name(stem: str, title: str, artist: str | None) -> None:
    assert from_name(stem) == (title, artist)


def aac(kbps: int | None, channels: int = 2, profile: str = "LC") -> dict:
    return {"codec": "aac", "profile": profile, "channels": channels, "kbps": kbps}


@pytest.mark.parametrize(
    ("stream", "args"),
    [
        (aac(126), ["-c:a", "copy"]),
        (aac(256), ["-c:a", "copy"]),
        (aac(320), ["-c:a", "aac", "-b:a", "256k", "-ac", "2"]),
        (aac(None), ["-c:a", "aac", "-b:a", "256k", "-ac", "2"]),
        (aac(192, channels=6), ["-c:a", "aac", "-b:a", "192k", "-ac", "2"]),
        (aac(128, profile="HE-AAC"), ["-c:a", "aac", "-b:a", "128k", "-ac", "2"]),
        ({"codec": "ac3", "profile": None, "channels": 6, "kbps": 192}, ["-c:a", "aac", "-b:a", "192k", "-ac", "2"]),
        ({"codec": "mp3", "profile": None, "channels": 2, "kbps": 128}, ["-c:a", "aac", "-b:a", "128k", "-ac", "2"]),
        ({"codec": "pcm_f32le", "profile": None, "channels": 2, "kbps": 2822}, ["-c:a", "aac", "-b:a", "256k", "-ac", "2"]),
    ],
)
def test_codec_args_copies_small_stereo_aac_else_encodes_at_most_256k(stream: dict, args: list[str]) -> None:
    assert codec_args(stream) == args


@pytest.mark.parametrize(
    ("text", "french"),
    [
        ("Adieu jolie Candy\nje ne t'oublierai pas\ndans la nuit", True),
        ("I don't want to close my eyes\nI don't want to fall asleep", False),
        ("Là ta đi trên con đường\nTa mơ về nơi xa", False),
        ("", False),
    ],
)
def test_is_french(text: str, french: bool) -> None:
    assert is_french(text) is french


def record(id: int, artist: str, lyrics: str) -> dict:
    return {"id": id, "trackName": "Fallin", "artistName": artist, "duration": 210, "plainLyrics": lyrics}


def test_song_versions_takes_every_record_of_the_title_when_none_is_the_singers() -> None:
    searches = []

    def search(params: dict) -> list[dict]:
        searches.append(params)
        return [record(1, "Alicia Keys", "I keep on fallin in and out of love with you"), record(2, "X", "je ne sais pas")]

    found = song_versions({"title": "Fallin", "artist": "Andy Trâm"}, search)
    assert searches[-1] == {"track_name": "Fallin"} and len(searches) == 3
    assert [v["name"][:8] for v in found["own"]] == ["lrclib 1"]


def test_song_versions_with_no_singer_searches_the_title_once() -> None:
    searches = []

    def search(params: dict) -> list[dict]:
        searches.append(params)
        return [record(1, "Alicia Keys", "I keep on fallin in and out of love with you")]

    found = song_versions({"title": "Fallin", "artist": None}, search)
    assert searches == [{"track_name": "Fallin"}]
    assert [v["name"][:8] for v in found["own"]] == ["lrclib 1"]
