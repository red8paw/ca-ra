import type { Song } from "@ca-ra/supabase-api";
import MiniSearch from "minisearch";
import { normalise } from "./normalise";

export type SongMatch = {
  song: Song;
  /** Index terms that matched, normalised: feed them to `highlight`. */
  terms: string[];
};

/** Builds a title/artist index once; the returned function runs a query against it. */
export const createSongSearch = (songs: Song[]) => {
  const index = new MiniSearch<Song>({
    fields: ["title", "artist"],
    processTerm: normalise,
    searchOptions: {
      boost: { title: 2 },
      // As you type: the last word is often unfinished.
      prefix: true,
      // Typos per word. Short words must match exactly, or "em" matches "en".
      fuzzy: (term) => (term.length < 4 ? false : term.length < 8 ? 1 : 2),
      // Each word narrows the list, like most search boxes.
      combineWith: "AND",
    },
  });
  index.addAll(songs);
  const byId = new Map(songs.map((song) => [song.id, song]));

  return (query: string): SongMatch[] =>
    index.search(query).flatMap((result) => {
      const song = byId.get(String(result.id)); // MiniSearch types ids as `any`
      return song ? [{ song, terms: result.terms }] : [];
    });
};
