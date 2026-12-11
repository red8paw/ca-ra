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

- Code: `services/song-library`. The name: Claude's recommendation, accepted.
- Sam: the main pipeline, for real use, not the demo. Local files only: a music downloader gets them from the music stores
  (Spotify, Tidal, …) into Sam's music library, `{Artist}/{Year - Album}/` with a `cover.jpg`. No YouTube download.
- **A song is its ISRC** (Sam, 2026-12-08): every store release has one, and it names the recording, so the same
  song on two albums is one song. File names repeat across albums. Dashes in the tag are dropped. A file with no
  ISRC, one the database refuses (`songs.id`'s check), or the same ISRC as another file, is listed and skipped; other
  ids wait until such a song turns up.
- **Steps:** one command per step, run by hand; each skips what is done.
  1. `songs`: every `.flac` under the folder, its tags and its album's `cover.jpg` → `library/songs.json`.
  2. `separate`: `mel_band_roformer_karaoke_gabox_v2`, overlap 16 (D82) → wav → `original.m4a`, `vocals.m4a`,
     `instrumental.m4a`.
  3. `lyrics`: the song's lyrics versions, edited by Claude till they are what is sung (below) → `lyrics.txt` and
     `lyrics.json` (its log).
  4. `align`: alignment-bench's `flow.py` ([its notes](../benches/alignment/solution.md)) without its lyrics check
     (step 3 did it), in its `ca-ra-alignment` env → `karaoke.json` v2.0 and `status.json`.
  5. `upload` and 6. `publish` (below).
- **Its own folder per song** (`library/<ISRC>/`): the working copy; the database holds only finished songs.
- **Audio:** AAC-LC 256 kbps with `+faststart`, one lossy encode from the lossless source or the model's wav.
- **Lyrics: Claude in place of a person** (Sam, 2026-12-10). Lyrics sites are noise (lines A to Z, a repeat written
  once, another version or song), and no code rule finds the sung lyrics. `lrclib.py` and alignment-bench's
  `lyrics_loop.py`. Plain text only (no LRC times to handle):
  1. **Versions:** the `LYRICS` tag (the downloader fills it from LRCLIB) and LRCLIB's records of the title by the singer: any
     of the song's artists, as whole words; the search uses the first. Bracketed parts are dropped (backing vocals,
     `[x2]`), then versions with the same words, and versions in another script (a Japanese or Korean version: the
     aligners can't spell it).
  2. **Each version aligned** and checked against what is heard; its score is the share of lines with no report.
     Verify alone can't pick: it passes lines A to Z.
  3. **Other singers' records** of the title join only when the singer's best version scores under 50% (on 49
     Vietnamese songs: broken ones 0% or less, all others 77% or more), and only those with 60% of their words in the
     singer's versions (a cover, not another song of the same title). Claude's recommendations, accepted. They are
     secondary: covers change words ("anh" → "em"), so Claude keeps the singer's own words.
  4. **Claude** (`claude -p`, Sonnet, at most 4 rounds), from the best version, **unless that version is clean**
     (verify `ok` and no line report; Claude's recommendation, accepted 2026-12-10): on 44 songs Claude changed a word
     at most from a clean start (it missed one: Hơn Cả Yêu's sung intro), and 43 of 50 live Vietnamese songs start
     clean, so a batch needs Claude for about 1 song in 7. Each round it sees every version, what
     was heard by time, and each line's time, sureness and heard words, and answers `done`, `edit` (new lyrics, with
     words from the versions and sung sounds only, else refused) or `incomplete` (singing no version has). **Backing
     vocals are not kept** (Sam): the speech model hears the lead vocals stem only, so a line the separation moved to
     the backing is dropped, as it should be.
  - `done` → `lyrics.txt`. `incomplete`, 4 rounds without `done`, or no versions → no `lyrics.txt`: `lyrics` lists
    the song, and a person writes it (a draft is in `lyrics.json`). `lyrics.txt` is never overwritten, and a song with
    a `lyrics.json` isn't run again (delete it to run again).
  - Tested (2026-12-10): on 49 Vietnamese songs, 20 that stopped at the old lyrics check → 0; Sam checked 9 by ear,
    lyrics and timing all right. About 20,000 input and 2,000 output tokens a song Claude runs on; `lyrics.json`
    logs each song's, and `lyrics_changes.py` (alignment-bench) lists every change Claude made, by kind, with the
    alignment before and after: the data for code rules later.
- **Quality:** `status.json` says `ok` or `check` (lines the aligner is unsure of). `check` is the warning: `align`
  lists it, and a person fixes `lyrics.txt` (a newer `lyrics.txt` is aligned again). Only `ok` songs upload (Sam,
  2026-12-08): a `check` song uploads once a fix makes it `ok`.
- **Upload to Sam's NAS** (Sam, 2026-12-08; it replaces R2, D81): an S3 API (Garage), at `<ISRC>/<file>`.
  `aws s3 sync` of `original.m4a`, `instrumental.m4a`, `vocals.m4a` (not played, D42; Sam's choice, a copy off the
  PC), `karaoke.json` and `cover.jpg` (the album's, fit in 600 × 600 px by ffmpeg: the albums' are 3000 px, up to
  4 MB; the app shows them small, D50). Endpoint, region, keys and bucket in `services/song-library/.env` (Sam: one
  place, easy to switch), under the AWS CLI's own names; the keys reach it through its environment, never its command
  line. The AWS CLI and ffmpeg are already here: no new dependency. Never deletes: the NAS rejects the AWS CLI's
  DELETE today (2026-12-08).
- **Publish to Supabase:** `publish` upserts the `ok` songs that have a `cover.jpg` (made by `upload`, so they went
  through it) into `songs` (D35), with the secret key from `.env` (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`), through
  PostgREST with Python's own `urllib`: no new dependency. The language is the bench's rule (`text.language`). One
  request for all songs, and one bad row fails it, so a song with no title or artist tag is listed and not sent.
- **Rejected:** extending the YouTube worker (built around jobs in Supabase; removed with them); BS-RoFormer for bolero
  songs (one model for now, Sam's call); overlap 50 (about 3 times slower, for little gain); the `SYNCEDLYRICS` tag in
  place of `LYRICS` (Sam, 2026-12-10: on 199 songs both have the same words in 183, and the flow stops 46 songs instead
  of 48; too small a gain, and plain text needs no LRC handling, such as times and header tags); picking the best
  version by code alone (verify passes lines A to Z, and often no version has the sung order or repeats); the code
  lyrics check and its Claude judge in `align` (they stopped right lyrics on spoken words; the loop replaces them);
  Musixmatch (Sam: the price) and Genius (it blocks scripts).

## D86 · Separation for alignment only: Mel-Band RoFormer (Kim), overlap 2

- Code: alignment-bench's `stems.py` (the measure). The pipeline for these songs is not built yet.
- Sam, 2026-12-11: about 5,000 karaoke videos (`.mkv`, hard subtitles) already have an instrumental: a Music track
  and a Karaoke track, in the same timing. Separating them for the best instrumental would take weeks of GPU.
- **Two separations, by job:**
  - **Full flow** (D83: the instrumental is played): gabox v2 or BS-RoFormer at overlap 16 (D82). Slow, instrumental
    first.
  - **Alignment only** (the instrumental is already there): `vocals_mel_band_roformer` (Kim), overlap 2, on the
    original → the vocals stem for `flow.py`. Fast, voice first. It takes out every voice, backing vocals too, so a
    lead line can't be lost in the backing (gabox's fault on 3 library songs).
- **Measured** on the 91 `ok` library songs, against their `karaoke.json` (gabox, overlap 16; RTX 3060 Ti): 52 s a
  song (5,000 songs: about 3 days); no lost line (over 2 s off) of its own: its 2 Vietnamese ones are lost by every
  stem tried, so they are probably gabox's; English, every song with no lost line. Numbers:
  [`tried.md`](../benches/alignment/tried.md).
- **Rejected:** the original only, no separation (English: lost lines in 57% of songs); vocals = Music − Karaoke
  (the Karaoke tracks are another render: the music doesn't cancel, and spectral subtraction sounds broken, Sam);
  BS-RoFormer at overlap 2 (twice as slow, more lost lines) or 4 (4 times as slow, no gain); overlap 1 (5 s faster
  on Kim, and no overlap at the chunk joins).
- **Open:** the lyrics step hears the vocals stem, and Kim's keeps the backing vocals, which the lyrics must not keep
  (D83). Not tested.

## D87 · The karaoke pack pipeline (`karaoke-pack`)

- Code: `services/karaoke-pack`. Sam, 2026-12-11: a pack of karaoke videos (`.mkv`, about 5,000 songs; 49 to test),
  each with a Music and a Karaoke audio track in the same timing, and hard subtitles. Its own service: it reuses
  song-library's code (`lrclib.py`, `library.py`) and alignment-bench's flow, and changes neither.
- **Steps**, run by hand, each skipping what is done (as D83):
  1. `audio <folder>`: title and singers from the file name (`00008 Title - Singer  Singer`; "Nhạc Ngoại" is no
     singer), and the two audio tracks → `original.m4a`, `instrumental.m4a`. The video stays as it is (Sam deletes
     the pack later).
  2. `separate`: Kim's Mel-Band RoFormer, overlap 2, on the original → `vocals.m4a`, for alignment only (D86).
  3. `lyrics`: song-library's LRCLIB versions; when none is by the singer (no name, or a cover singer), every
     record of the title (Sam). Then the lyrics loop as D83: the best version, Claude unless it is clean.
  4. `align`: the flow → `karaoke.json`, `status.json`, as D83.
- **Which track is the Music:** the track's "Music" tag; else the track where the Vietnamese speech model hears more
  letters. The order changes from video to video: on the 49, the voice was in track 2 for 3, tags and model agreeing.
  Under 1.5 times more, it is listed for a person to hear (1 of the 3 tested).
- **Audio:** AAC-LC in `.m4a` (D63), at most 256 kbps. A stereo AAC-LC track at 256 kbps or less is copied (no second
  lossy encode); any other is encoded at its own bitrate, at most 256 kbps, in stereo (DVD tracks are AC3 5.1). The
  pack has AAC at about 125 to 320 kbps, AC3 at 192 kbps, one MP3 and one PCM track.
- **French songs are skipped** (Sam): French versions are dropped (more French than English common words), so a
  French song has no lyrics and stops. Other languages are not handled.
- **Claude:** on for the 49 test songs. `lyrics --no-claude` for a large run: a song that needs Claude gets a
  `lyrics.json` with the verdict `claude off` and no `lyrics.txt`; a later `lyrics` run with Claude does those songs.
- **Not decided yet** (Sam, later): the song id (no ISRC in the pack; the file name for now, which the database
  refuses), the covers (maybe a public song search for both), upload and publish.

## D85 · Song lists to Spotify playlists, for a music downloader (`spotify-playlist`)

- Code: `services/spotify-playlist`.
- Sam: the music downloader gets a public Spotify playlist into the music library (D83), and making a playlist of 100 songs by
  hand is slow; a helper in the repo, not a song-library step; the song lists in git; two playlists Sam made,
  `Cà Ra [Eng]` and `Cà Ra [Vie]` (2026-12-09).
- **How:** `en` and `vi` (the playlists' ids in `package.json`): each `Artist - Title` line of the list is a Spotify
  search, and the first studio result by the line's artist goes in (accents and case ignored; live versions only
  when nothing else comes back). A cover by another singer is `missing`, never added. A song already in
  the playlist (the same ISRC, D83, so the single and the album count once; the URI when Spotify has no ISRC) is
  skipped, so a list grows and runs again. The matches are printed: a person checks them before
  the downloader gets them.
- **Sign-in:** the authorization code flow with PKCE, so only the app's Client ID (in `.env`), no secret. Spotify
  needs the app's owner to have Premium. Python's own modules, in song-library's conda env: no new dependency.
- **Rejected:** a song-library step (the library starts at the `.flac` files, D83); making the playlist by hand.
