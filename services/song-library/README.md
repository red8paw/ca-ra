# song-library

The main song pipeline (D83): it turns a folder of `.flac` files into the karaoke library. Another program gets the
files; this one never downloads. `services/song-worker` stays as the YouTube demo.

| Step       | Does                                                                                 | Writes                                                          |
| ---------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------- |
| `songs`    | reads every `.flac` in the folder: title, artist, album, year, duration, ISRC (tags) | `library/songs.json`                                            |
| `separate` | gabox v2 (D82), overlap 16: lead vocals out, backing vocals stay in the instrumental | `library/<song>/original.m4a`, `vocals.m4a`, `instrumental.m4a` |
| `lyrics`   | the official lyrics in the file's `LYRICS` tag                                       | `library/<song>/lyrics.txt`                                     |
| alignment  | not yet: needs an alignment bench first                                              |                                                                 |
| upload     | not yet: the storage isn't decided                                                   |                                                                 |

`<song>` is the file name without `.flac`. `library/` is not in git.

- **Each step skips what is done**, so stop it any time (Ctrl+C) and run it again. To redo a song, delete its files.
- `songs` reads the folder again each time: new files join the list.
- `lyrics` lists the songs with no `LYRICS` tag: add their `lyrics.txt` by hand. It never overwrites `lyrics.txt`,
  so hand fixes stay.
- `separate` keeps going when a song fails and lists the failed songs at the end. The model writes wav into
  `<song>/tmp/`; ffmpeg encodes the three files to AAC 256 kbps (`+faststart`); `tmp/` is deleted.

## Set up (once)

It uses separation-bench's conda env, `ca-ra-separation` (see [its README](../separation-bench/README.md)), and
ffmpeg on PATH. The first `separate` downloads the model (900 MB) into `models/` (not in git); to skip that, copy
`mel_band_roformer_karaoke_gabox_v2.ckpt` from `../separation-bench/models/`.

## Run

In the Miniforge Prompt (or Anaconda Prompt), from the repo root:

```sh
pnpm --filter @ca-ra/song-library songs "F:\musics\Cà Ra"
pnpm --filter @ca-ra/song-library separate     # about 6 to 7 min per song on an RTX 3060 Ti
pnpm --filter @ca-ra/song-library lyrics
```

Run `separate` in your own terminal: 73 songs take about 8 hours.

## Test

```sh
pnpm --filter @ca-ra/song-library py:test
```
