# D63: Audio files: AAC 160 kbps in .m4a, from YouTube's best audio

- **Status:** decided (Sam: AAC, 160 kbps default, bitrate and cookies in the env · Claude's recommendation: the
  rest) · 2026-11-17
- **Tags:** audio, worker, storage, performance
- **Code:** `services/song-worker/steps.py` (`audio`, `download_command`, `encode_command`, `check_duration`),
  `services/song-worker/worker.py` (`Env`), `services/song-worker/envs/models.yml` (`soundfile`),
  `supabase/migrations/20261117120000_songs_bucket_takes_aac.sql`
- **Related:** D10, D42, D48 (updates points 6 and 8), `docs/alignment-plan.md` (step 6)

## Decision

1. **Files:** `<song id>/original.m4a`, `instrumental.m4a`, `vocals.m4a`: AAC-LC, 160 kbps by default, with
   `+faststart` (the index first, so the browser starts playing before the whole file is in). The vocals stay (D42's
   "Vocals only", and re-alignment runs on them).
2. **Chain:** yt-dlp keeps YouTube's best audio as it is (no re-encode) → demucs writes wav stems → ffmpeg encodes
   the 3 files. Each file gets one lossy encode from the source (before: source → mp3 320 → demucs → mp3 320).
3. **Worker env** (`services/song-worker/.env`, both optional): `AUDIO_BITRATE_KBPS` (64–320, default 160) and
   `YT_COOKIES_FILE`, a YouTube Premium cookie file, outside the repo. Checked when the worker starts. The format is
   fixed in code: changing it needs a bucket type, an extension and a browser check, not a setting.
4. **Length check before demucs:** from the duration and the bitrate, with a 10% margin (AAC comes out ~2.5% over
   its bitrate). The 20 MB bucket limit (D48) fits about 16 min at 160 kbps.
5. **Bucket:** allows `audio/mp4` too. `audio/mpeg` stays: the fake's samples (D30) and the test fixtures use mp3
   paths, and only the worker writes audio (rule 19).
6. Songs made before D63 keep their mp3 until re-processed; the player and the alignment step take either.

## Why

- **Dry run (2026-11-17, `gq5rusq-u2s`, 3:42, RTX 3060 Ti).** Today's chain: 25.4 MB for 3 files. New: 13.0 MB.
  demucs 104 s with wav out, 111 s with mp3 out. Each `.m4a` decodes at 0.00 ms offset from its source. Alignment on
  the m4a vocals: same 320 words; word starts differ from the mp3 run by a median of 32 ms (p90 52 ms), from the
  separation (another input, random shifts), not the codec.
- **YouTube's source.** Without a login the best audio is Opus ~135 kbps (format 251) or AAC ~130 kbps (140); the
  old "320K" only set the mp3 re-encode. With Premium cookies: Opus ~263 kbps (774) or AAC ~258 kbps (141). A better
  source gives demucs cleaner input, which matters more than the output bitrate.
- **160 kbps:** not audible against higher rates on phone speakers, and demucs' own artefacts are larger than the
  codec's. About 75 songs fit in Supabase's free 1 GB. The env setting allows a change without code.
- **AAC, not Opus:** AAC plays in every browser. Opus needs a recent Safari (older iPhones fail), for ~20% smaller
  files.
- **soundfile:** torchaudio 2.8 had no audio backend in `ca-ra-models`, so demucs could only write mp3 (likely the
  error Sam saw with wav before).

## Rejected

- Opus or a format setting in the env (see above).
- demucs mp3 320 → AAC: two lossy encodes. The fallback if wav ever breaks again.
- Keeping mp3 320: twice the size for no quality (the source is ~135–263 kbps).
- Removing `audio/mpeg` from the bucket: many test files change, nothing gained.

## Consequences

- Without cookies, or when they expire, yt-dlp quietly takes the ~135 kbps format. The worker log shows which one:
  `Downloading 1 format(s): 774` (Premium) or `251`.
- The cookies are a login to Sam's Google account: never in git, never uploaded. The worker log prints the file's
  path (in the yt-dlp command), not its content.
- The 6 published songs are re-processed in the new format (alignment plan step 6), then the old files are deleted.
