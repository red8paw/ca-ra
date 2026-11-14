import httpx
import pytest

from lrclib import LyricsNotFound, find_lyrics


def lrclib(exact: tuple[int, object], search: list[dict] | None = None) -> httpx.MockTransport:
    def handle(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/api/get":
            return httpx.Response(exact[0], json=exact[1])
        return httpx.Response(200, json=search or [])

    return httpx.MockTransport(handle)


def test_takes_the_exact_match():
    transport = lrclib((200, {"trackName": "Bin", "plainLyrics": " la la \n"}))

    assert find_lyrics("Bin", "Cá Hồi Hoang", transport) == "la la"


@pytest.mark.parametrize(
    "exact",
    [(404, {"code": 404}), (200, {"trackName": "Bin", "plainLyrics": None, "instrumental": True})],
)
def test_searches_when_the_exact_match_has_no_lyrics(exact):
    transport = lrclib(exact, [{"trackName": "Bin (Live)", "plainLyrics": "la"}])

    assert find_lyrics("Bin", "Cá Hồi Hoang", transport) == "la"


def test_skips_search_results_of_another_song():
    results = [
        {"trackName": "Another song", "plainLyrics": "wrong"},
        {"trackName": "BIN", "plainLyrics": ""},
        {"trackName": "Bin", "plainLyrics": "right"},
    ]

    assert find_lyrics("bin", "Cá Hồi Hoang", lrclib((404, {}), results)) == "right"


def test_says_what_to_do_when_nothing_matches():
    transport = lrclib((404, {}), [{"trackName": "Another song", "plainLyrics": "wrong"}])

    with pytest.raises(LyricsNotFound, match="No lyrics on LRCLIB for 'Cá Hồi Hoang - Bin'"):
        find_lyrics("Bin", "Cá Hồi Hoang", transport)


def test_a_server_error_is_not_a_missing_song():
    with pytest.raises(httpx.HTTPStatusError):
        find_lyrics("Bin", "Cá Hồi Hoang", lrclib((500, {})))
