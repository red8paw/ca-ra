# D43: Search: two indexes, one search box

- **Status:** decided · 2026-11-13 · lyrics search: low priority, after admin
- **Tags:** search, performance, lyrics
- **Code:** `apps/web/src/search`
- **Related:** D23, D29, D35

## Decision

Title/artist search and lyrics search are two features in code, with one search box for the user.

- **Title/artist:** a MiniSearch index built from `listSongs` on the main thread (D23). Vietnamese text is folded
  with `normalise()` (`processTerm`). Prefix search, typo tolerance by word length (none under 4 letters, 1 under 8,
  else 2), title boosted ×2, every word must match (`AND`).
- **Lyrics** (low priority, after admin; Api: a new `listSongLyrics()` call, `listSongs` stays small): a second index, loaded lazily. Its results show as a second group with a snippet,
  when the index is ready; typing never waits for it. Build it on the main thread first and measure with a large
  dataset; move it to a Web Worker only if the numbers show long tasks.
- **"No results → request this song":** a YouTube link or id, read in the browser (`search/youtube-video-id.ts`);
  the database checks the id format again.

## Why

The title index is small (about 50 KB for 1000 songs) and fast to build. Lyrics are about 1.8 KB per song (D29),
so 1000 songs need about 1.8 MB of text: a slower download and a slower index build. Splitting them keeps title
search instant and makes the heavy part a clear, measured piece of frontend work.

## Rejected

- One index on title, artist and lyrics: title search would wait for every lyric.
- A separate "lyrics mode" toggle: the user must know where the words come from before searching.

## Consequences

- The fake seeds 8 more published songs (real metadata) that play the published sample (D30), so their lyrics
  are that sample's lyrics.
- Lyrics search is low priority (Sam, 2026-11-13): auth, RLS and CSP come first. D44 already generates lyrics,
  so it is one slice later.
