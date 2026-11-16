# D43: Search: two indexes, one search box

- **Status:** decided · 2026-11-13 · lyrics search: see D61 (deferred, on the server)
- **Tags:** search, performance, lyrics
- **Code:** `apps/web/src/search`
- **Related:** D23, D29, D35, D61

## Decision

One search box. It searches titles and artists in the browser; lyrics search is deferred and will run on the
server (D61).

- **Title/artist:** a MiniSearch index built from `listSongs` on the main thread (D23). Vietnamese text is folded
  with `normalise()` (`processTerm`). Prefix search, typo tolerance by word length (none under 4 letters, 1 under 8,
  else 2), title boosted ×2, every word must match (`AND`).
- **Lyrics:** see D61.
- **"No results → request this song":** a YouTube link or id, read in the browser (`search/youtube-video-id.ts`);
  the database checks the id format again.

## Why

The title index is small (about 50 KB for 1000 songs) and fast to build, so title search answers at once. Lyrics
are about 1.8 KB per song (D29): too heavy for the browser (D61).

## Rejected

- One index on title, artist and lyrics: title search would wait for every lyric (and see D61).
- A separate "lyrics mode" toggle: the user must know where the words come from before searching.

## Consequences

- The fake seeds 8 more published songs (real metadata) that play the published sample (D30), so their lyrics
  are that sample's lyrics.
- Lyrics search: D61. D44 already generates lyrics, for when it is built.
