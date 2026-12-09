# Song pipeline

From a `.flac` file in Sam's music library to a song in the app. The benches' notes (models, numbers, what was tried):
[`separation.md`](../benches/separation.md) and [`alignment/`](../benches/alignment/handoff.md). The YouTube pipeline
(requests, jobs, the worker, the admin pages) is in the tag `v1-youtube-r2`.

## D35 · Songs: one row per finished song, keyed by its ISRC

- Code: `supabase/migrations`, `packages/backend-api/src/dto.ts`, `domain.ts`, `services/song-library` (`publish`).
- Sam: purge the database and start over; design it so an admin can later publish and hide songs, edit the lyrics and
  align again (2026-12-08). The table is Claude's recommendation, accepted.

```
profiles   id (= auth user), role ('user' | 'admin')
songs      id (the ISRC, check ^[A-Z]{2}[A-Z0-9]{3}[0-9]{7}$), title, artist, language ('en' | 'vi'),
           duration_seconds, lyrics,
           original_audio_path, instrumental_path, vocals_path, synced_lyrics_path, cover_path,
           published_at? (default now()), created_at, updated_at
```

- **A row is a finished song.** `song-library` uploads the files first, then `publish` upserts the row, so every
  column is `not null` (except `published_at`) and the app never meets a half-made song.
- **The id is the ISRC** (D83), also the song's folder on the NAS (D10). Upsert by id: running `publish` again updates
  the song.
- **Published** = `published_at` is set. A new song is published; an admin hides one by clearing it (in SQL until
  the admin pages come back, D47). `publish` never sends `published_at`, so a hidden song stays hidden.
- **For the admin pages to come:** `lyrics` is the text the timings were made from; an edit there, then `align` again,
  writes a new `karaoke.json`. Whether a song needs aligning again is the lyrics compared with the timings' words: no
  extra column. Known limit: `publish` overwrites `lyrics` from `lyrics.txt` (a `shortcut:` in `library.py`).
- **Profiles store only the role.** Name and photo come from Supabase Auth (D78).
- **Rejected:** song rows before the files exist (a stage and jobs, as v1); a `uuid` id next to the ISRC (two ids for
  one song); album and year columns (nothing shows them yet).

## D29 · Synced lyrics in a file, plain lyrics in Postgres

- The synced lyrics JSON (34–110 KB, read whole, never queried) is a file on the NAS, at `songs.synced_lyrics_path`;
  the `Api` returns `syncedLyricsUrl`. The plain lyrics (median 1.8 KB) are `songs.lyrics`, for search (D61).
- **Naming:** "synced lyrics" = with timestamps (as in LRC files); "lyrics" alone = plain text.
- A signed URL is saved for 24 h (D65), and `aws s3 sync` replaces a file in place, so a song aligned again can show
  its old timings for up to a day on a device that played it. Known limit, fine while Sam is the only one aligning.
- **Rejected:** lyrics only in a file; synced JSON in a `jsonb` column.

## D63 · Audio files: AAC-LC in .m4a, with +faststart

- Code: `services/song-library/library.py` (`encode_command`).
- **Files:** `<ISRC>/original.m4a`, `instrumental.m4a`, `vocals.m4a`: AAC-LC with `+faststart` (plays before the whole
  file is in), one lossy encode from the lossless source or the model's wav. 256 kbps (D83).
- **Why:** AAC plays in every browser.
- **Rejected:** Opus (older iPhones fail); mp3 (twice the size for the same quality).

## D82 · Compare separation models by ear first (`separation-bench`)

- Code: `services/separation-bench`. The models, the listening test and the times:
  [`separation.md`](../benches/separation.md).
- Sam: the best audio quality possible; try models better than demucs. The tool is Claude's recommendation, accepted.
- **How:** `pnpm --filter @ca-ra/separation-bench compare "<file>"` splits one song with every model in
  `compare.py` (RoFormers through audio-separator, overlap 16) and writes AAC 256 kbps files to listen to, plus the
  time each took.
- **Own conda env** (`ca-ra-separation`): audio-separator pulls a CPU-only torch unless torch is pinned in the same
  install. `song-library` uses it too.
- **Why:** RoFormer models score higher than demucs on vocals, and karaoke models keep the backing vocals in the
  instrumental. Scores don't say how a song sounds, so Sam listens before the pipeline changes.
- **Rejected:** forking demucs (Meta archived it; the gains are in newer models); scoring with SDR (needs the
  separated stems as a reference, which we don't have).

## D83 · The main pipeline: local `.flac` files (`song-library`)

- Code: `services/song-library`.
- Sam: the main pipeline, for real use, not the demo; local files only (Antra gets them into Sam's music library,
  `{Artist}/{Year - Album}/` with a `cover.jpg`, so no YouTube download); gabox v2 for separation; AAC 256 kbps;
  official lyrics only (the file's tag), missing ones added by hand; alignment-bench's flow for the word times
  ([its notes](../benches/alignment/solution.md)). The name: Claude's recommendation, accepted.
- **A song is its ISRC** (Sam, 2026-12-08): every store release has one, and it names the recording, so the same
  song on two albums is one song. File names repeat across albums. Dashes in the tag are dropped. A file with no
  ISRC, one the database refuses (`songs.id`'s check), or the same ISRC as another file, is listed and skipped; other
  ids wait until such a song turns up.
- **Steps:** `songs` (every `.flac` under the folder: its tags and its album's `cover.jpg` → `library/songs.json`),
  `separate` (`mel_band_roformer_karaoke_gabox_v2`, overlap 16, D82 → wav → `original.m4a`, `vocals.m4a`,
  `instrumental.m4a`), `lyrics` (the `LYRICS` tag → `lyrics.txt`), `align` (alignment-bench's `flow.py`, in its
  `ca-ra-alignment` env → `karaoke.json` v2.0 and `status.json`), `upload` and `publish` (below). One command per step, run by
  hand; each skips what is done.
- **Quality:** `status.json` says `ok`, `check` (lines the aligner is unsure of) or `lyrics` (the lyrics don't match
  the singing: no `karaoke.json`). `check` and `lyrics` are the warnings: `align` lists them, and a person fixes
  `lyrics.txt` (a newer `lyrics.txt` is aligned again). Only `ok` songs upload (Sam, 2026-12-08): a `check` song
  uploads once a fix makes it `ok`.
- **Audio:** AAC-LC 256 kbps with `+faststart`, one lossy encode from the lossless source or the model's wav.
- **Lyrics:** the official lyrics in the file's tag. A song with none is listed; its `lyrics.txt` is added by hand and
  never overwritten.
- **Its own folder per song** (`library/<ISRC>/`): the working copy; the database holds only finished songs.
- **Upload to Sam's NAS** (Sam, 2026-12-08; it replaces R2, D81): an S3 API (Garage), at `<ISRC>/<file>`. `aws s3 sync` of `original.m4a`, `instrumental.m4a`, `vocals.m4a` (not played, D42;
  Sam's choice, a copy off the PC), `karaoke.json` and `cover.jpg` (the album's, fit in 600 × 600 px by ffmpeg: the
  albums' are 3000 px, up to 4 MB; the app shows them small, D50). Endpoint, region, keys and bucket
  in `services/song-library/.env` (Sam: one place, easy to switch), under the AWS CLI's own names; the keys reach it
  through its environment, never its command line. The AWS CLI and ffmpeg are already here: no new
  dependency. Never deletes: the NAS rejects the AWS CLI's DELETE today (2026-12-08).
- **Publish to Supabase:** `publish` upserts the `ok` songs that have a `cover.jpg` (made by `upload`, so they went
  through it) into `songs` (D35), with the secret key from `.env` (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`), through
  PostgREST with Python's own `urllib`: no new dependency. The language is the bench's rule (`text.language`). One
  request for all songs, and one bad row fails it, so a song with no title or artist tag is listed and not sent.
- **Rejected:** extending the YouTube worker (built around jobs in Supabase; removed with them); BS-RoFormer for bolero songs (one
  model for now, Sam's call); LRCLIB (official lyrics are better); overlap 50 (about 3 times slower, for little gain).

## D85 · Song lists to Spotify playlists, for Antra (`spotify-playlist`)

- Code: `services/spotify-playlist`.
- Sam: Antra downloads a public Spotify playlist into the music library (D83), and making a playlist of 100 songs by
  hand is slow; a helper in the repo, not a song-library step; the song lists in git; two playlists Sam made,
  `Cà Ra [Eng]` and `Cà Ra [Vie]` (2026-12-09).
- **How:** `en` and `vi` (the playlists' ids in `package.json`): each `Artist - Title` line of the list is a Spotify
  search, and the first studio result by the line's artist goes in (accents and case ignored; live versions only
  when nothing else comes back). A cover by another singer is `missing`, never added. A song already in
  the playlist (the same ISRC, D83, so the single and the album count once; the URI when Spotify has no ISRC) is
  skipped, so a list grows and runs again. The matches are printed: a person checks them before
  Antra downloads.
- **Sign-in:** the authorization code flow with PKCE, so only the app's Client ID (in `.env`), no secret. Spotify
  needs the app's owner to have Premium. Python's own modules, in song-library's conda env: no new dependency.
- **Rejected:** a song-library step (the library starts at the `.flac` files, D83); making the playlist by hand.
