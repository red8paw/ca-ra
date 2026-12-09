import pytest

from playlist import by_artist, pick, read_list, song_key


def test_read_list_splits_artist_and_title_and_skips_blank_lines():
    text = "Queen - Bohemian Rhapsody\n\nMr. Big - To Be with You\n"
    assert read_list(text) == [("Queen", "Bohemian Rhapsody"), ("Mr. Big", "To Be with You")]


def test_read_list_keeps_a_dash_inside_the_title():
    assert read_list("a-ha - Take On Me - 2017") == [("a-ha", "Take On Me - 2017")]


def test_read_list_fails_on_a_line_without_artist():
    with pytest.raises(SystemExit, match="Line 2"):
        read_list("Queen - Bohemian Rhapsody\nBohemian Rhapsody")


@pytest.mark.parametrize(
    ("names", "picked"),
    [
        (["Creep - Live", "Creep"], "Creep"),
        (["Hello (Live at the Royal Albert Hall)", "Hello"], "Hello"),
        (["Live and Let Die"], "Live and Let Die"),
        (["Wonderwall - Live"], "Wonderwall - Live"),
    ],
)
def test_pick_prefers_a_studio_version(names, picked):
    assert pick([{"name": name} for name in names]) == {"name": picked}


def test_pick_returns_none_when_nothing_was_found():
    assert pick([]) is None


@pytest.mark.parametrize(
    ("track", "key"),
    [
        ({"uri": "spotify:track:single", "external_ids": {"isrc": "GBAHS1100197"}}, "GBAHS1100197"),
        ({"uri": "spotify:track:album", "external_ids": {"isrc": "gb-ahs-11-00197"}}, "GBAHS1100197"),
        ({"uri": "spotify:track:no-isrc", "external_ids": {}}, "spotify:track:no-isrc"),
        ({"uri": "spotify:track:no-ids"}, "spotify:track:no-ids"),
    ],
)
def test_song_key_is_the_isrc_else_the_uri(track, key):
    assert song_key(track) == key


@pytest.mark.parametrize(
    ("artist", "names", "matches"),
    [
        ("Erik", ["ERIK"], True),
        ("Jack", ["Jack - J97"], True),
        ("Lam Truong", ["Lam Trường"], True),
        ("Đàm Vĩnh Hưng", ["Dam Vinh Hung"], True),
        ("Mr. Big", ["Mr. Big"], True),
        ("Hòa Minzy", ["Mr. Siro"], False),
        ("SOOBIN", ["HA Live"], False),
        ("Mỹ Linh", ["TRANG"], False),
        ("Ed Sheeran", ["Taylor Swift", "Ed Sheeran"], True),
    ],
)
def test_by_artist_ignores_accents_and_case_but_not_another_singer(artist, names, matches):
    assert by_artist(artist, {"artists": [{"name": name} for name in names]}) == matches
