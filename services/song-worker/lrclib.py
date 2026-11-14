"""Plain lyrics from LRCLIB (lrclib.net): the exact match first, then a search (v1 step 02)."""

import httpx
from pydantic import BaseModel, TypeAdapter

BASE_URL = "https://lrclib.net/api"
HEADERS = {"User-Agent": "ca-ra-song-worker"}


class LyricsNotFound(Exception):
    pass


class Track(BaseModel):
    trackName: str = ""
    plainLyrics: str | None = None


tracks = TypeAdapter(list[Track])


def lyrics_of(track: Track) -> str | None:
    return (track.plainLyrics or "").strip() or None


def pick(results: list[Track], title: str) -> str | None:
    """The lyrics of the first result whose name contains the title. v1 fell back to the first
    result, which could be another song."""
    wanted = title.casefold()
    for track in results:
        if wanted in track.trackName.casefold() and lyrics_of(track):
            return lyrics_of(track)
    return None


def find_lyrics(title: str, artist: str, transport: httpx.BaseTransport | None = None) -> str:
    with httpx.Client(base_url=BASE_URL, headers=HEADERS, timeout=30, transport=transport) as http:
        exact = http.get("/get", params={"track_name": title, "artist_name": artist})
        if exact.status_code != 404:
            exact.raise_for_status()
            if found := lyrics_of(Track.model_validate(exact.json())):
                return found

        search = http.get("/search", params={"q": f"{artist} {title}"})
        search.raise_for_status()
        if found := pick(tracks.validate_python(search.json()), title):
            return found

    raise LyricsNotFound(
        f"No lyrics on LRCLIB for '{artist} - {title}'. "
        "Fix the title or artist and retry, or type the lyrics."
    )
