import { skipToken, useQuery } from "@tanstack/react-query";
import { api } from "../api/api";
import { fetchSyncedLyrics } from "./fetch-synced-lyrics";

/** The audio URLs and the synced lyrics of one song: what <Player> needs. */
export const usePlayback = (songId: string) => {
  const sources = useQuery({
    queryKey: ["playback-sources", songId],
    queryFn: () => api.getPlaybackSources(songId),
    // INTERVIEW: Infinity: a new signed URL = a new audio src = the song restarts mid-song. Here a refetch is a BUG, not just waste.
    // A refetch could return new signed URLs and restart the audio mid-song.
    staleTime: Infinity,
  });
  const lyricsUrl = sources.data?.syncedLyricsUrl;
  const lyrics = useQuery({
    queryKey: ["synced-lyrics", lyricsUrl],
    queryFn: lyricsUrl ? () => fetchSyncedLyrics(lyricsUrl) : skipToken,
    // D29: a signed URL lives at most a day; new timings may show a day late (a known limit).
    staleTime: Infinity,
  });
  return { sources, lyrics };
};
