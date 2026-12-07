# Song pipeline and worker

From a YouTube link to a published song. Alignment quality: [`../alignment.md`](../alignment.md).

## D35 · Requests, songs, jobs: store facts, derive state

- Code: `packages/backend-api/src/dto.ts`, `domain.ts`, `fake/views.ts`, `supabase/migrations`.

```
profiles       id (= auth user), role ('user' | 'admin')
song_requests  id, youtube_video_id, requested_by, created_at
               unique (requested_by, youtube_video_id)
songs          id, youtube_video_id (unique), title, artist, language     ← admin, on approval
               duration_seconds?, original_audio_path?, instrumental_path?,
               vocals_path?                                               ← audio step
               lyrics?                                                    ← lyrics step, or the admin
               synced_lyrics_path?                                        ← alignment step
               published_at?                                              ← admin, after review
               created_at, updated_at
               check: published → every file and the lyrics are present
jobs           id, song_id, step ('audio' | 'lyrics' | 'alignment'),
               status ('queued' | 'running' | 'succeeded' | 'failed'), error?,
               created_at, started_at?, finished_at?
```

- **One song = one YouTube video = one set of audio files = one lyrics text.** No variants.
- **A request is a log row:** "user X wants video Y". No status, no rejection. The admin view hides videos that
  already have a song; grouping by video gives a request count.
- **Approval:** the admin types title, artist and language (prefilled from YouTube, D59) and the audio step is queued.
  The admin can also add a video with no user request (D64).
- **Steps:**

  | Step        | Does                                                                     | When it fails, the admin…                             |
  | ----------- | ------------------------------------------------------------------------ | ----------------------------------------------------- |
  | `audio`     | yt-dlp download + demucs: original, instrumental, vocals, duration (D63) | retries (failures are rare)                           |
  | `lyrics`    | LRCLIB exact match, then search                                          | fixes title / artist and retries, or types the lyrics |
  | `alignment` | stable-ts on the **vocals** + convert to `karaoke.json`                  | fixes the lyrics and retries, or re-taps lines (D51)  |

- **Stage** = the first step whose output is missing, then `review`, then `published`. Computed (view `admin_songs`,
  `private.stage_of`), never stored. A step that succeeds queues the next missing one.
- **A retry is a new job row**, so every past error stays visible. One queued or running job per song.
- **New lyrics clear the synced lyrics** (made from the old text). A published song must be unpublished before its
  lyrics change.
- **Profiles store only the role.** Name and photo come from Supabase Auth (D78).
- Users see a `Song` with every field present; the admin sees `AdminSong` with the stage and the current job.
- **Why:** the admin works on a song over several steps, so the row must exist before it is complete. A stored status
  next to the files and jobs would keep the same fact twice. Vocals are kept because every re-alignment reads them.
- **Rejected:** a `processing` / `ready` status on `songs`; song rows only when complete; a separate `song_lyrics`
  table; request statuses and rejection; an artists table; song variants; `lyrics_source`.

## D29 · Synced lyrics in Storage, plain lyrics in Postgres

- The synced lyrics JSON (34–110 KB, read whole, never queried) is a file in Storage, at `songs.synced_lyrics_path`;
  the `Api` returns `syncedLyricsUrl`. The plain lyrics (median 1.8 KB) are `songs.lyrics`, for search (D61).
- **Naming:** "synced lyrics" = with timestamps (as in LRC files); "lyrics" alone = plain text.
- A path's content never changes: timing edits (D51) and every worker upload (`karaoke-<ms>.json`, also the audio)
  get a new file name, so a saved signed URL and the browser's cached copy are never stale (D65). Old files stay in R2.
- **Rejected:** lyrics only in Storage; synced JSON in a `jsonb` column.

## D08, D48 · The worker: one loop on the GPU PC, models in child processes

- Code: `services/song-worker`, `supabase/migrations/20261114*_*.sql`, `.github/workflows/ci.yml`.
- Claude's recommendation, accepted (Sam: "write all the code based on your recommendation").
- **Where:** Sam's Windows GPU PC. The frontend never calls the model; tests and CI never need it. The worker pulls
  jobs, so nothing reaches the PC from outside. Its service-role key lives only in `services/song-worker/.env`.
- **Loop:** every 10 s it calls `fail_stale_jobs()`, then claims the oldest queued job (`claim_job`, `FOR UPDATE SKIP
LOCKED`) and: (1) runs the step in an empty temp folder; (2) uploads the files; (3) calls `complete_job` (saves the
  outputs, queues the next step). Files first, so the database never points to a missing file. Any error →
  `fail_job` with a message the admin reads. One job at a time.
- **Safe from the models:** demucs and stable-ts run in a child process (`conda run`) with a time limit (30 min;
  10 min for yt-dlp). A crash, non-zero exit or hang fails the job and kills the whole process tree (no model left on
  the GPU); the worker goes on. A Supabase error is logged and retried 10 s later. Ctrl+C fails the current job, then
  stops.
- **Stuck jobs:** a job `running` for over 2 hours lost its worker; `fail_stale_jobs()` fails it ("Timed out: the
  worker stopped during this job"), so Retry works. A time limit, not "fail all running jobs at start", so two workers
  never fail each other's jobs. 2 h because an audio job can take ~55 min.
- **SQL:** `claim_job`, `complete_job`, `fail_job`, `fail_stale_jobs`: one transaction each, `service_role` only. They
  skip test rows (`[test]` / `[e2e]` titles, `private.is_test_song`), so a live worker can't break a test run (D46).
- **Two conda envs:** `ca-ra-worker` (Python 3.12, supabase-py, pydantic, httpx, pytest: no model, so CI can test it)
  and `ca-ra-models` (torch 2.8, demucs 4.0.1, stable-ts 2.19.1, soundfile; CUDA 12.8). conda-forge (Miniforge).
- **Lyrics step:** LRCLIB exact match, then search, but only a result whose name contains the title.
- **Alignment step:** stable-ts `large-v3` on the vocals (`remove_instant_words=False`), then `karaoke.json`. Unaligned
  last words (an outro nobody sings) come with no duration and `karaoke.py` drops them. The step fails with a
  message when: no words; one line for many-line lyrics; under 90% of words aligned; lines out of time order. Lines
  with no words are dropped.
- **Tests:** pytest for the pure parts and the loop (a fake Api), next to the code as `*_test.py`, in CI. Contract
  rules 17 and 18 for the SQL. The models are checked by running a real song.
- **Known limits:** a worker whose computer sleeps during a job can be failed as stale; when it wakes, `complete_job`
  is refused, but its upload already replaced the files (rare; a path per job would leave old files). The first run
  downloads `large-v3` (3 GB). Open: stable-ts vs whisperx.
- **Rejected:** models in the worker's process (a native crash stops it; Python's `try` can't catch it); one env for
  everything (CI would install torch); plain `httpx`; Supabase Realtime instead of polling; failing every running job
  at start.

## D63 · Audio files: AAC 160 kbps in .m4a, from YouTube's best audio

- Code: `services/song-worker/steps.py`, `worker.py` (`Env`), `envs/models.yml`,
  `supabase/migrations/20261117120000_songs_bucket_takes_aac.sql`.
- Sam: AAC, 160 kbps default, bitrate and cookies in the env; the rest is Claude's recommendation.
- **Files:** `<song id>/original-<ms>.m4a`, `instrumental-<ms>.m4a`, `vocals-<ms>.m4a` and `karaoke-<ms>.json`; AAC-LC
  with `+faststart` (plays before the whole file is in). A retry uploads new files (D29).
- **Chain:** yt-dlp keeps YouTube's best audio as it is → demucs (`htdemucs_ft --two-stems=vocals --shifts 4`) writes
  wav → ffmpeg encodes the 3 files. One lossy encode from the source.
- **Env** (both optional): `AUDIO_BITRATE_KBPS` (64–320, default 160) and `YT_COOKIES_FILE` (a YouTube Premium cookie
  file, outside the repo, never in git or uploaded). The format is fixed in code.
- **Length check before demucs** (duration × bitrate + 10%). The bucket's 20 MB limit is hard (Sam): about 16 min at
  160 kbps. The bucket also allows `audio/mpeg` (the fake's samples and test fixtures).
- **Why:** 25.4 → 13.0 MB per song in a dry run; same words aligned (start times within a median 32 ms). Without a
  login YouTube's best is ~135 kbps (Opus 251); with Premium ~263 kbps (774): cleaner input for demucs matters more
  than the output bitrate. 160 kbps isn't audible on phone speakers; ~75 songs fit in the free 1 GB. AAC plays in
  every browser.
- **Known limit:** without cookies, or when they expire, yt-dlp quietly takes ~135 kbps. The log shows the format:
  `774` (Premium) or `251`.
- **Rejected:** Opus (older iPhones fail); a format setting; mp3 320 → AAC (two lossy encodes; the fallback if wav
  breaks); keeping mp3 320 (twice the size, no quality).

## D82 · Compare separation models by ear first (`separation-bench`)

- Code: `services/separation-bench`.
- Sam: the best audio quality possible; try models better than demucs. The tool is Claude's recommendation, accepted.
- **How:** `pnpm --filter @ca-ra/separation-bench compare "<file>"` splits one song with every model in
  `compare.py` (RoFormers through audio-separator, overlap 16) and writes AAC 256 kbps files to listen to, plus the
  time each took.
- **Own conda env** (`ca-ra-separation`): audio-separator pulls a CPU-only torch unless torch is pinned in the same
  install, so it stays out of the worker's `ca-ra-models` until a model is chosen.
- **Why:** RoFormer models score higher than demucs on vocals, and karaoke models keep the backing vocals in the
  instrumental. Scores don't say how a song sounds, so Sam listens before the worker changes.
- **Rejected:** forking demucs (Meta archived it; the gains are in newer models); scoring with SDR (needs the
  separated stems as a reference, which we don't have).

## D83 · The main pipeline: local `.flac` files (`song-library`)

- Code: `services/song-library`.
- Sam: the main pipeline, for real use, not the demo; local files only (another program gets them, so no YouTube
  download); gabox v2 for separation; AAC 256 kbps; official lyrics only (the file's tag), missing ones added by hand;
  alignment waits for an alignment bench; upload waits for Sam's own server. The name: Claude's recommendation,
  accepted.
- **Steps:** `songs` (the folder's `.flac` tags → `library/songs.json`), `separate`
  (`mel_band_roformer_karaoke_gabox_v2`, overlap 16, D82 → wav → `original.m4a`, `vocals.m4a`,
  `instrumental.m4a`), `lyrics` (the `LYRICS` tag → `lyrics.txt`). One command per step, run by hand; each skips what
  is done.
- **Audio:** AAC-LC 256 kbps with `+faststart`, one lossy encode from the lossless source or the model's wav.
- **Lyrics:** the official lyrics in the file's tag. A song with none is listed; its `lyrics.txt` is added by hand and
  never overwritten.
- **Its own folder per song** (`library/<file name>/`), no database: quality first, the app comes with upload.
- **Rejected:** extending `song-worker` (built around YouTube jobs in Supabase); BS-RoFormer for bolero songs (one
  model for now, Sam's call); LRCLIB (official lyrics are better); overlap 50 (about 3 times slower, for little gain).

## D84 · Choose the aligner by score (`alignment-bench`)

- Code: `services/alignment-bench`; the flow is `flow.py`. Results and how they were measured: its README.
- Sam: lyrics timed word by word, for Vietnamese and English songs, right whenever the lyrics are right, with the least
  work by a person, for thousands of songs; wrong lyrics give a specific error (fixing them is a later bench); rethink,
  don't keep stable-ts by default. The choices below are Claude's, under Sam's go-ahead to decide.
- **Score first:** Vietnamese: line starts against the `SYNCEDLYRICS` tag, each song after its own median offset (some
  tags were made for another copy of the track). English: the 20 English songs of JamendoLyrics MultiLang, every word
  timed by people (AAE, PCO). A line over 2 s off is lost. A song with no lost line is clean.
- **The flow:** the language from the lyrics text; the lyrics check; CTC forced alignment over the whole song with the
  model of that language, on the average of the vocals stem and the original mix, every letter less likely (log −3)
  where the vocals are silent; untimed words filled and held words lit until the voice stops; then status `lyrics`,
  `check` (lines the aligner is unsure of) or `ok`.
- **Models:** Vietnamese `nguyenvulebinh/lyric-alignment` (wav2vec2 trained on Vietnamese songs, CC BY-NC 4.0: no
  commercial use); English torchaudio's `WAV2VEC2_ASR_LARGE_LV60K_960H`. Each wins on its own language. Vietnamese:
  98% of lines within 0.5 s, 12 lost in 2,836, all but one flagged. English: AAE 0.20 s, 2% lost, all in flagged songs.
- **Lyrics check:** the model writes down what it hears; by time, a line unlike what was heard is reported wrong, and
  words heard in no line (or many more than a line has) are reported missing. Claude (`claude -p`, Sonnet, no tools,
  cached) judges the wrong-line reports; missing reports stay. Vietnamese: no false alarm on the sample, all 8 real
  bad-lyrics songs found. English finds big mistakes but not wrong words: open.
- **Small samples** for anything that uses the GPU or Claude, until the flow is decided (Sam).
- **Own conda env** (`ca-ra-alignment`), so the worker's `ca-ra-models` stays as it is.
- **Rejected:** stable-ts (loses lines at breaks and song ends); speech to text first, then matching (Whisper, with the
  lyrics as its prompt or not: far worse on both languages, a minute of GPU a song); line first, then words (no gain);
  the multilingual MMS model (worse on both); Whisper as a second listener for the lyrics check (no clear gain); the
  vocals stem alone (it lacks lines a second voice sings); the original mix alone (instruments look like words in
  breaks); moving a stray word next to its line by rule (it moved right words too).
