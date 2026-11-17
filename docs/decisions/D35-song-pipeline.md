# D35: Song pipeline: requests, songs, jobs

- **Status:** decided · 2026-11-13 · replaces parts of D26, D29, D31
- **Tags:** data, worker, admin, lyrics
- **Code:** `packages/supabase-api/src/dto.ts`, `domain.ts`, `fake/views.ts`
- **Related:** D10, D26, D29, D31, D36, D59, D64

## Decision

Four tables. **Store facts, derive state.**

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
- **A request is a log row:** "user X wants video Y". No status, no rejection. A user can request a video that
  already has a song; the admin view hides it. Grouping by video gives a request count.
- **Approval:** the admin types title, artist and language (prefilled from the YouTube title) and the audio step is
  queued. The admin can also add a video without a user's request (D64).
- **Steps** (from the v1 pipeline):

  | Step        | Does                                                               | When it fails, the admin…                             |
  | ----------- | ------------------------------------------------------------------ | ----------------------------------------------------- |
  | `audio`     | yt-dlp download + demucs: original, instrumental, vocals, duration | retries (failures are rare)                           |
  | `lyrics`    | lrclib exact match, then search                                    | fixes title / artist and retries, or types the lyrics |
  | `alignment` | stable-ts on the **vocals** + convert to the synced lyrics JSON    | fixes the lyrics and retries (manual alignment later) |

- **Stage** = the first step whose output is missing; then `review`; then `published`. Computed (view
  `admin_songs`), never stored. A step that succeeds queues the next missing one.
- **A retry is a new job row**, so every past error stays visible.
- **New lyrics clear the synced lyrics** (they were made from the old text). A published song must be unpublished
  before its lyrics change.
- **Profiles store only the role.** The name and avatar come from Supabase Auth.

## Why

The admin works on a song over several steps (typing lyrics, fixing the title), so the song row must exist before it
is complete. Storing a status as well as the files and jobs would keep the same fact in two places. Vocals are
stored because alignment (and every re-alignment) reads them; the audio step is slow and needs the GPU.

## Rejected

- A `processing` / `ready` status on `songs` (duplicates files + jobs).
- Song rows created only when complete (in-progress data needs a home).
- A separate `song_lyrics` table (1:1, same lifecycle, read together for search).
- Request statuses and rejection; artists table; song variants; `lyrics_source`.

## Consequences

- Users see a `Song` with every field present; the admin sees `AdminSong` with the stage and the current job.
- Storing all three audio files costs space; dropping `original_audio_path` later is easy if the player
  doesn't need it (how the player switches to the original sound is decided with the player).
- ~~Open: prefill title / artist from YouTube in the browser (oEmbed allows CORS) or in the backend.~~ Closed by
  D59: in the admin's browser.
- ~~Open: a job stuck in `running` (the worker died) blocks Retry, and nothing cancels it yet.~~ Closed by D48:
  a job running for over an hour is failed, so Retry works again.
