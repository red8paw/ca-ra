# karaoke-pack

The karaoke pack pipeline (D87): a pack of karaoke videos (`.mkv`, a Music and a Karaoke audio track, hard
subtitles) into karaoke songs. Its own service: it reuses song-library's LRCLIB search and file writers and
alignment-bench's flow, and changes neither.

| Step             | Does                                                                                   | Writes                                                          |
| ---------------- | -------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `audio <folder>` | title and singers from the file name; the Music track; both tracks as AAC (≤ 256 kbps) | `library/songs.json`, `<song>/original.m4a`, `instrumental.m4a` |
| `separate`       | Kim's Mel-Band RoFormer, overlap 2, for alignment only (D86)                           | `<song>/vocals.m4a`                                             |
| `lyrics`         | LRCLIB's versions (the title alone when none is the singer's), French dropped, Claude  | `<song>/lyrics.txt`, `lyrics.json`                              |
| `align`          | alignment-bench's flow                                                                 | `<song>/status.json`, `karaoke.json`                            |

`<song>` is the video's file name for now (no ISRC; the id, covers, upload and publish are not decided yet).
`library/` is not in git. Each step skips what is done, so stop it any time (Ctrl+C) and run it again.

- `audio` lists the videos where the speech model is unsure which track has the voice: listen to those.
- `lyrics --no-claude`: songs that need Claude get the verdict `claude off` and wait for a `lyrics` run with Claude.
  `lyrics` lists every song with no `lyrics.txt`.

## Run

Envs: `ca-ra-alignment` (alignment-bench) and `ca-ra-separation` (separation-bench). Kim's model is read from
`../separation-bench/models/`. In PowerShell, from the repo root:

```powershell
pnpm --filter @ca-ra/karaoke-pack audio "D:\KaraokePack"   # about 5 s a video
pnpm --filter @ca-ra/karaoke-pack separate                 # about 1 min a song
pnpm --filter @ca-ra/karaoke-pack lyrics                   # seconds, or about 1 min with Claude
pnpm --filter @ca-ra/karaoke-pack align                    # about 2 s a song
```

## Test

```sh
pnpm --filter @ca-ra/karaoke-pack py:test
```
