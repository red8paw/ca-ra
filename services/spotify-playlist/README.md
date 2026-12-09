# spotify-playlist

Make a public Spotify playlist from a song list (D85). Antra downloads the playlist into the music library, and
[song-library](../song-library/README.md) takes it from there. Not a song-library step: a helper to fill the library.

## Set up (once)

1. At [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard), **Create app**: Redirect URI
   `http://127.0.0.1:8888/callback` (exactly), API **Web API**.
2. Copy `.env.example` to `.env` and set `SPOTIFY_CLIENT_ID` (the app's Settings). No client secret.

It runs in song-library's conda env (`ca-ra-separation`): only Python's own modules.

## Run

```sh
pnpm --filter @ca-ra/spotify-playlist playlist playlists/en-karaoke.txt "ca-ra English karaoke"
```

The browser opens to sign in. Each line prints its match (`ok  Artist - Title  →  what Spotify found`), then the
playlist's link and the songs not found. Each song is the first studio result of a search, so check the matches
before Antra downloads them: a cover or a re-recording can come first.

## Song lists

`playlists/*.txt`: one `Artist - Title` per line, single singers (no duets, no rap parts).

- `en-karaoke.txt`: 100 popular English karaoke songs, from the classics to 2024.

## Test

```sh
pnpm --filter @ca-ra/spotify-playlist py:test
```
