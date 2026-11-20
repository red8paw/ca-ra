import { z } from "zod";

export const songViews = ["grid", "list"] as const;
export type SongView = (typeof songViews)[number];

const storageKey = "ca-ra.songView";
// INTERVIEW: localStorage = small preferences only (theme, grid/list, language), parsed with zod. Never server data.
// D21: localStorage is outside data; anything unknown is the grid.
const songViewSchema = z.enum(songViews).catch("grid");

/** The home list's view, saved on this device (D60), like the karaoke settings (D55). */
export const loadSongView = (): SongView => {
  try {
    return songViewSchema.parse(localStorage.getItem(storageKey));
  } catch {
    return "grid"; // storage blocked (some private modes)
  }
};

export const saveSongView = (view: SongView) => {
  try {
    localStorage.setItem(storageKey, view);
  } catch {
    // Not kept; the list still changes.
  }
};
