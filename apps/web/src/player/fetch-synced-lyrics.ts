import { syncedLyricsSchema, type SyncedLyrics } from "@ca-ra/lyrics-core/synced-lyrics";

export const fetchSyncedLyrics = async (url: string): Promise<SyncedLyrics> => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Synced lyrics: HTTP ${response.status}`);
  // D21, D40: the file comes from outside the app, so it is parsed, never cast.
  return syncedLyricsSchema.parse(await response.json());
};
