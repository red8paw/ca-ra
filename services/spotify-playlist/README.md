# spotify-playlist

Add a song list to a public Spotify playlist (D85). A music downloader gets the playlist into the music library, and
[song-library](../song-library/README.md) takes it from there. Not a song-library step: a helper to fill the library.

## Set up (once)

1. Log in to [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard) with the **Premium**
   account (the app's owner must have Premium) and **Create app**: Redirect URI `http://127.0.0.1:8888/callback`
   (exactly), API **Web API**.
2. Copy `.env.example` to `.env` and set `SPOTIFY_CLIENT_ID` (the app's Settings). No client secret.

It runs in song-library's conda env (`ca-ra-separation`): only Python's own modules.

## Run

```sh
pnpm --filter @ca-ra/spotify-playlist en    # playlists/en-karaoke.txt → Cà Ra [Eng]
pnpm --filter @ca-ra/spotify-playlist vi    # playlists/vi-karaoke.txt → Cà Ra [Vie]
```

The browser opens: sign in with the account that owns the playlists. Each line prints `add` (with what Spotify
found), `have` (the same recording, by ISRC, is already in the playlist) or `missing`. Each song is the first
studio result of a search, so check the `add` lines before the downloader gets them: a cover or a re-recording can come
first. Running again adds only the new lines.

## Song lists

`playlists/*.txt`: one `Artist - Title` per line, single singers (no duets, no rap parts). The playlist each one
goes to is its script's id in `package.json` (the last part of the playlist's link).

- `en-karaoke.txt`: 100 popular English karaoke songs, from the classics to 2024.
- `vi-karaoke.txt`: 25 popular Vietnamese karaoke songs, added to the 75 Sam picked by hand in the playlist.

## Test

```sh
pnpm --filter @ca-ra/spotify-playlist py:test
```
