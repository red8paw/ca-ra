# D29: Synced lyrics in Storage, plain lyrics in Postgres

- **Status:** decided · 2026-11-13 · plain lyrics moved to `songs.lyrics` by D35
- **Tags:** lyrics, data, storage, search
- **Code:** `packages/supabase-api/src/dto.ts`
- **Related:** D07, D23, D28

## Decision

The synced lyrics JSON (timings) is a file in Storage, referenced by `songs.synced_lyrics_path` (the `Api` returns it as `syncedLyricsUrl`). The plain lyrics text is in Postgres (`song_lyrics`, 1:1 with `songs`).

Naming: "synced lyrics" = with timestamps (the standard term, as in LRC files); "lyrics" alone = plain text.

## Why

Many people search by lyrics, not by title. The JSON (34–110 KB) is read whole and never queried. The plain text (median 1.8 KB) is the search corpus. Song list queries stay small.

## Rejected

Lyrics only in Storage; synced JSON in a `jsonb` column.

## Consequences

The worker writes both from the same alignment output. Timing edits (D07) upload a new versioned file. Search design to revisit (D23).
