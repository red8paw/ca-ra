import { lyricsAligns } from "@ca-ra/lyrics-core/layout";
import { useSyncExternalStore } from "react";
import { z } from "zod";
import { lyricsFonts } from "../lyrics/lyrics-fonts";

export const lyricsSizes = ["s", "m", "l", "xl"] as const;
export const sungColors = ["white", "teal", "accent"] as const;
export const motions = ["moving", "still"] as const;

/** Multiplies the lyrics font size the canvas width gives. */
export const fontScales: Record<(typeof lyricsSizes)[number], number> = {
  s: 0.8,
  m: 1,
  l: 1.25,
  xl: 1.5,
};

// INTERVIEW: localStorage is user-editable + old versions' data: parse like an API. .catch per field: one bad value keeps the rest. try/catch: storage can be blocked.
// D21: localStorage is outside data. Each field falls back on its own, so one bad value keeps the rest.
const settingsSchema = z.object({
  font: z.enum(lyricsFonts).catch("system"),
  size: z.enum(lyricsSizes).catch("m"),
  align: z.enum(lyricsAligns).catch("left"),
  sungColor: z.enum(sungColors).catch("white"),
  motion: z.enum(motions).catch("moving"),
});
export type KaraokeSettings = z.infer<typeof settingsSchema>;

export const defaultKaraokeSettings = settingsSchema.parse({});
const storageKey = "ca-ra.karaoke";

/** The saved JSON; anything missing or unknown is the default. */
export const parseKaraokeSettings = (saved: string | null): KaraokeSettings => {
  try {
    return settingsSchema.catch(defaultKaraokeSettings).parse(JSON.parse(saved ?? "{}"));
  } catch {
    return defaultKaraokeSettings; // not JSON
  }
};

const load = () => {
  try {
    return parseKaraokeSettings(localStorage.getItem(storageKey));
  } catch {
    return defaultKaraokeSettings; // storage blocked (some private modes)
  }
};

// D55: one copy for the page, so the lyrics and the background change together.
let current = load();
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useKaraokeSettings = () => useSyncExternalStore(subscribe, () => current);

export const changeKaraokeSettings = (change: Partial<KaraokeSettings>) => {
  current = { ...current, ...change };
  try {
    localStorage.setItem(storageKey, JSON.stringify(current));
  } catch {
    // Not kept; the player still changes.
  }
  for (const listener of listeners) listener();
};
