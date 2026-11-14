# D51: Fix word timings by re-tapping one line

- **Status:** accepted (Claude's recommendation; Sam asked to fix word timings easily, and likes tapping Space)
  · 2026-11-14 · raises D07's priority
- **Tags:** admin, lyrics, player, supabase, storage
- **Code:** `packages/lyrics-core/src/retime.ts`, `apps/web/src/admin/timing-editor.tsx`,
  `supabase/migrations/20261114190000_save_synced_lyrics.sql`, `packages/supabase-api/src/api.ts`
  (`saveSyncedLyrics`)
- **Related:** D07, D29, D35, D40, D41, D46 (rule 19), D48

## Decision

1. **Re-tap one line, not the song.** stable-ts gets most lines right; the admin redoes only the wrong ones. The
   line plays from 2 s before it, at 0.75× speed (the pitch stays), and the admin presses Space (or the Tap
   button) as each word starts.
2. **From taps to timings** (`retimeLine`, pure, in lyrics-core): a word starts at its tap and ends at the next
   tap; the last word keeps its length but ends before the next line. Taps that would break the player (wrong
   count, backwards, a line out of order) are refused.
3. **Reaction time:** each tap is moved 0.1 s earlier (in song time, so × the speed).
4. **Saving:** the app uploads a new file `songs/<song id>/karaoke-<time>.json`, then `save_synced_lyrics`
   points the song to it. Only songs in review, like the lyrics (D35). The function checks that the file exists.
5. **Storage rule:** admins may only _add_ `karaoke-*.json` files in an existing song's folder: no overwrite, no
   delete, no audio. The file keeps every field of the old one (`syncedLyricsSchema` keeps unknown top-level
   fields: metadata, breaks).

## Why

Tapping the whole song is ~300 taps, and human taps are late by 100–250 ms. stable-ts is usually right, so most
songs need no edit, or one or two lines. A new file per edit keeps the old timings and keeps signed URLs
cacheable (D29).

## Rejected

- **Tap the whole song:** slow, and less precise than stable-ts on the lines it gets right.
- **Drag word edges on a waveform:** precise, but a big UI (waveform, hit areas, touch) to build and test.
- **Overwrite `karaoke.json`:** an admin storage rule with update rights could also replace the audio; and a
  cached signed URL could show the old timings.
- **Validating the JSON in SQL:** the app checks it with the same schema the player uses (lyrics-core).

## Consequences

- Old timing files stay in the bucket (small: 30–100 KB). The worker's next alignment writes `karaoke.json` again.
- The reaction offset is fixed (0.1 s). If taps feel late or early, make it a setting.
- The fake serves saved timings as `data:` URLs (dev and tests only; a CSP build blocks them).
