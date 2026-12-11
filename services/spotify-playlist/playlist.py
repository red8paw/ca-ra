"""Add a song list to a public Spotify playlist (D85), for a music downloader to get into the music library.

  python playlist.py <list.txt> <playlist id>

The list has one "Artist - Title" per line. Each song is the first studio match of a Spotify search: check the
printed matches before the downloader gets them. Songs already in the playlist are skipped, so a list can grow and run
again. SPOTIFY_CLIENT_ID comes from .env (see README.md).
"""

import base64
import hashlib
import http.server
import json
import os
import secrets
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
import webbrowser
from pathlib import Path
from urllib.error import HTTPError

ENV_FILE = Path(__file__).parent / ".env"
API = "https://api.spotify.com/v1"
# Spotify accepts a loopback IP, not "localhost". The same URI is set in the app's dashboard.
REDIRECT_URI = "http://127.0.0.1:8888/callback"
# Both: Spotify can treat a playlist as private even when the app shows it on the profile.
SCOPES = "playlist-modify-public playlist-modify-private"
# The API takes at most 100 tracks per request.
BATCH = 100


def load_env(file: Path) -> dict[str, str]:
    """KEY=value lines from the .env file; variables already set win."""
    values: dict[str, str] = {}
    if file.is_file():
        for line in file.read_text(encoding="utf-8").splitlines():
            key, equals, value = line.partition("=")
            if equals and not key.strip().startswith("#"):
                values[key.strip()] = value.strip()
    return {**values, **os.environ}


def read_list(text: str) -> list[tuple[str, str]]:
    """(artist, title) per "Artist - Title" line; blank lines are skipped, a line without " - " fails."""
    songs = []
    for number, line in enumerate(text.splitlines(), 1):
        if line.strip():
            artist, dash, title = line.partition(" - ")
            if not dash:
                sys.exit(f'Line {number} is not "Artist - Title": {line}')
            songs.append((artist.strip(), title.strip()))
    return songs


def is_live(name: str) -> bool:
    return "- live" in name.lower() or "(live" in name.lower()


def fold(text: str) -> str:
    """Lower case without accents, so "Lam Truong" is "Lam Trường" and "ERIK" is "Erik"."""
    text = unicodedata.normalize("NFD", text.lower().replace("đ", "d"))
    return "".join(c for c in text if not unicodedata.combining(c))


def by_artist(artist: str, track: dict) -> bool:
    """One of the track's artists is the list's artist: "Jack" matches "Jack - J97", not a cover by "HA Live"."""
    return any(fold(artist) in fold(a["name"]) or fold(a["name"]) in fold(artist) for a in track["artists"])


def pick(tracks: list[dict]) -> dict | None:
    """The first studio result (its timings match the lyrics); a live one only when nothing else came back."""
    return next((t for t in tracks if not is_live(t["name"])), tracks[0] if tracks else None)


def song_key(track: dict) -> str:
    """The recording's ISRC (D83: a song is its ISRC), the same on the single and the album; else its URI."""
    isrc = (track.get("external_ids") or {}).get("isrc") or ""
    return isrc.replace("-", "").upper() or track["uri"]


def sign_in(client_id: str) -> str:
    """An access token, by the authorization code flow with PKCE: no client secret to keep."""
    verifier = secrets.token_urlsafe(64)
    digest = hashlib.sha256(verifier.encode()).digest()
    challenge = base64.urlsafe_b64encode(digest).rstrip(b"=").decode()
    state = secrets.token_urlsafe(16)
    query = urllib.parse.urlencode({
        "client_id": client_id,
        "response_type": "code",
        "redirect_uri": REDIRECT_URI,
        "code_challenge_method": "S256",
        "code_challenge": challenge,
        "scope": SCOPES,
        "state": state,
    })
    answer: dict[str, str] = {}

    class Callback(http.server.BaseHTTPRequestHandler):
        def do_GET(self) -> None:
            answer.update(urllib.parse.parse_qsl(urllib.parse.urlparse(self.path).query))
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b"Signed in. You can close this tab.")

        def log_message(self, *args: object) -> None:
            pass

    print("Sign in to Spotify in the browser...")
    webbrowser.open(f"https://accounts.spotify.com/authorize?{query}")
    with http.server.HTTPServer(("127.0.0.1", 8888), Callback) as server:
        while "code" not in answer and "error" not in answer:
            server.handle_request()
    if answer.get("state") != state or "code" not in answer:
        sys.exit(f"Sign-in failed: {answer.get('error', 'wrong state')}")
    form = urllib.parse.urlencode({
        "grant_type": "authorization_code",
        "code": answer["code"],
        "redirect_uri": REDIRECT_URI,
        "client_id": client_id,
        "code_verifier": verifier,
    }).encode()
    with urllib.request.urlopen("https://accounts.spotify.com/api/token", form) as response:
        return json.load(response)["access_token"]


def call(token: str, method: str, path: str, body: dict | None = None) -> dict:
    request = urllib.request.Request(
        API + path,
        method=method,
        data=None if body is None else json.dumps(body).encode(),
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(request) as response:
            return json.load(response)
    except HTTPError as error:
        if error.code == 429:  # too many requests: wait as long as Spotify asks, then again
            time.sleep(int(error.headers.get("Retry-After", "1")) + 1)
            return call(token, method, path, body)
        sys.exit(f"{method} {path} → {error.code}: {error.read().decode()}")


def search(token: str, query: str) -> list[dict]:
    params = urllib.parse.urlencode({"q": query, "type": "track", "limit": 5})
    return call(token, "GET", f"/search?{params}")["tracks"]["items"]


def playlist_keys(token: str, playlist_id: str) -> set[str]:
    """The song keys already in the playlist, page by page. Only the owner's playlists return their items."""
    keys: set[str] = set()
    path = f"/playlists/{playlist_id}/items?limit=50"  # 50: allowed before and after the 2026 limits
    while path:
        page = call(token, "GET", path)
        # A removed or local track comes back as null.
        keys |= {song_key(entry["item"]) for entry in page["items"] if entry.get("item")}
        path = (page["next"] or "").removeprefix(API)
    return keys


def add_songs(list_file: Path, playlist_id: str) -> None:
    songs = read_list(list_file.read_text(encoding="utf-8"))
    client_id = load_env(ENV_FILE).get("SPOTIFY_CLIENT_ID")
    if not client_id:
        sys.exit(f"Set SPOTIFY_CLIENT_ID in {ENV_FILE} (see README.md).")
    token = sign_in(client_id)
    have = playlist_keys(token, playlist_id)

    new, missing = [], []
    for artist, title in songs:
        # The field search misses some titles with punctuation; then a plain search.
        tracks = search(token, f'track:"{title}" artist:"{artist}"') or search(token, f"{artist} {title}")
        # The plain search returns covers and other songs too: missing beats a wrong song.
        track = pick([t for t in tracks if by_artist(artist, t)])
        if track is None:
            missing.append(f"{artist} - {title}")
            print(f"  missing  {artist} - {title}")
        elif song_key(track) in have:
            print(f"  have     {artist} - {title}")
        else:
            have.add(song_key(track))
            new.append(track["uri"])
            print(f"  add      {artist} - {title}  →  {track['artists'][0]['name']} - {track['name']}")

    for start in range(0, len(new), BATCH):
        call(token, "POST", f"/playlists/{playlist_id}/items", {"uris": new[start : start + BATCH]})

    print(f"\n{len(new)} added, {len(songs) - len(new) - len(missing)} already there, {len(missing)} not found.")
    if missing:
        print("Not found on Spotify:\n  " + "\n  ".join(missing))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    match sys.argv[1:]:
        case [list_file, playlist_id]:
            add_songs(Path(list_file), playlist_id)
        case _:
            sys.exit(__doc__)
