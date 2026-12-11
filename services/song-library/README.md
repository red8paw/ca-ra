# song-library

The main song pipeline (D83): it turns a music library of `.flac` files (a music downloader's `{Artist}/{Year - Album}/`) into the
karaoke library and publishes it to the app. The downloader gets the files; this one never downloads, and never writes to the
music library.

| Step       | Does                                                                                                | Writes                                                          |
| ---------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `songs`    | every `.flac` under the folder: ISRC, title, artist, album, year, duration; the album's `cover.jpg` | `library/songs.json`                                            |
| `separate` | gabox v2 (D82), overlap 16: lead vocals out, backing vocals stay in the instrumental                | `library/<song>/original.m4a`, `vocals.m4a`, `instrumental.m4a` |
| `lyrics`   | the `LYRICS` tag and LRCLIB's versions, edited by Claude till they are what is sung (D83)           | `library/<song>/lyrics.txt`, `lyrics.json`                      |
| `align`    | alignment-bench's flow: word times, lines to check                                                  | `library/<song>/status.json`, `karaoke.json`                    |
| `upload`   | the `ok` songs: the three `.m4a`, `karaoke.json` and a 600 px `cover.jpg`, to the NAS (S3 API)      | `library/<song>/cover.jpg`; `s3://<S3_BUCKET>/<song>/`          |
| `publish`  | the uploaded songs, added or updated in Supabase's `songs` table (D35); new songs are published     | Supabase                                                        |

`<song>` is the song's ISRC: the same recording on two albums is one song. `library/` is not in git.

- **Each step skips what is done**, so stop it any time (Ctrl+C) and run it again. To redo a song, delete its files.
- `songs` reads the folder again each time: new files join the list. It lists and skips a file with no ISRC, a bad
  ISRC, or the ISRC of a file before it (dashes don't count), and lists songs with no title, artist or cover. A song
  with no title or artist is never published: fix its tags, then run `songs` again.
- `lyrics` gathers each song's versions (the `LYRICS` tag, LRCLIB), aligns them, and lets Claude edit the best one,
  unless it is already clean: verify `ok` and every line like what is heard (D83). `lyrics.json` logs the versions,
  Claude's rounds and tokens. It writes `lyrics.txt` for a clean start, or when Claude says the lyrics are what is sung; it lists the other songs: write their `lyrics.txt` by hand (a draft is in `lyrics.json`).
  It never overwrites `lyrics.txt`, so hand fixes stay, and skips a song with a `lyrics.json`: delete it to run
  Claude again. It needs the separated stems, and keeps going when a song fails.
- `separate` keeps going when a song fails and lists the failed songs at the end. The model writes wav into
  `<song>/tmp/`; ffmpeg encodes the three files to AAC 256 kbps (`+faststart`); `tmp/` is deleted.
- `align` writes `status.json` for each song: `ok` or `check` (the lines a person should look at). At the end it
  lists every `check` song: those are the warnings. Fix `lyrics.txt` and run `align` again: a `lyrics.txt` newer than its
  `status.json` is aligned again. It keeps going when a song fails and lists the failed songs at the end.
- `upload` sends only new or changed files (`aws s3 sync`): a song aligned again sends its new `karaoke.json`. It
  never deletes on the NAS. It keeps going when a song fails and lists the failed songs at the end.
- `publish` sends every uploaded `ok` song in one request. A song an admin hid stays hidden. Run it after `upload`:
  a row must never point to files that aren't there.

## Set up (once)

It uses separation-bench's conda env, `ca-ra-separation` (see [its README](../separation-bench/README.md)), and
ffmpeg on PATH. `lyrics` and `align` use alignment-bench's env, `ca-ra-alignment` (see [its README](../alignment-bench/README.md));
`lyrics` also uses the Claude CLI and the internet (LRCLIB). The first `separate` downloads the model (900 MB) into `models/` (not in git); to skip that, copy
`mel_band_roformer_karaoke_gabox_v2.ckpt` from `../separation-bench/models/`.

`upload` uses the AWS CLI. Copy `.env.example` to `.env` in this folder and set the NAS endpoint, region, keys and
bucket. The `AWS_` names are the AWS CLI's own; `upload` passes them to it through its environment, so no AWS CLI
profile is needed. `publish` reads `SUPABASE_URL` and `SUPABASE_SECRET_KEY` from the same file.

## Run

In the Miniforge Prompt (or Anaconda Prompt), from the repo root:

```sh
pnpm --filter @ca-ra/song-library songs "F:\cara-library"
pnpm --filter @ca-ra/song-library separate     # about 6 to 7 min per song on an RTX 3060 Ti
pnpm --filter @ca-ra/song-library lyrics       # a clean song: seconds; else about 1 min and 20,000 Claude tokens
pnpm --filter @ca-ra/song-library align        # about 2 s per song once the models' output is cached
pnpm --filter @ca-ra/song-library upload
pnpm --filter @ca-ra/song-library publish-songs
```

Run `separate`, `lyrics` and `align` in your own terminal: 73 songs take about 8 hours to separate.

## Test

```sh
pnpm --filter @ca-ra/song-library py:test
```
