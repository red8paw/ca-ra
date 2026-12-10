import pytest

from lrclib import by_singer, short_title, versions

SONG = {"title": "Lâu Đài Tình Ái (Remix)", "artist": "Đàm Vĩnh Hưng;Đen"}
WORDS = "anh sẽ vì em làm thơ tình ái"


def record(id: int, artist: str, lyrics: str, title: str = "Lau Dai Tinh Ai") -> dict:
    return {"id": id, "trackName": title, "artistName": artist, "duration": 300.4, "plainLyrics": lyrics}


@pytest.mark.parametrize(
    ("title", "short"),
    [
        ("Phép Màu - Đàn Cá Gỗ OST", "Phép Màu"),
        ("Có Chàng Trai (Original)", "Có Chàng Trai"),
        ("Khóc", "Khóc"),
    ],
)
def test_short_title(title: str, short: str) -> None:
    assert short_title(title) == short


@pytest.mark.parametrize(
    ("artist", "same"),
    [
        ("Dam Vinh Hung", True),
        ("Đen, Thành Đồng", True),
        ("Đen Vâu", True),
        ("Hayden", False),
        ("Minh Tuyết", False),
    ],
)
def test_by_singer_matches_any_artist_as_whole_words(artist: str, same: bool) -> None:
    assert by_singer({"artistName": artist}, ["dam vinh hung", "den"]) is same


def test_versions_splits_own_and_other_singers() -> None:
    searches = []

    def find(params: dict) -> list[dict]:
        searches.append(params)
        if "artist_name" in params:
            return [record(1, "Dam Vinh Hung", "Bướm đêm khóc")]
        return [
            record(1, "Dam Vinh Hung", "Bướm đêm khóc"),
            record(2, "Lê Hiếu", f"{WORDS}\n{WORDS} nhé"),  # the same song: 15 of 16 words known
            record(3, "Cẩm Ly", "Về miền Tây hò ơi"),  # another song with the title
            record(4, "Tuấn Vũ", ""),  # no plain lyrics
            record(5, "Minh Tuyết", WORDS, title="Tình Bơ Vơ"),  # another title
        ]

    found = versions(SONG, f"{WORDS}.", find)
    assert searches == [
        {"track_name": "Lâu Đài Tình Ái", "artist_name": "Đàm Vĩnh Hưng"},
        {"track_name": "Lâu Đài Tình Ái"},
    ]
    assert [v["name"] for v in found["own"]] == ["the file tag", "lrclib 1: Lau Dai Tinh Ai, Dam Vinh Hung, 300 s"]
    assert [v["name"] for v in found["others"]] == ["lrclib 2: Lau Dai Tinh Ai, Lê Hiếu, 300 s"]


def test_versions_without_a_tag_or_artist() -> None:
    assert versions({"title": "X", "artist": None}, "", lambda _: []) == {"own": [], "others": []}
