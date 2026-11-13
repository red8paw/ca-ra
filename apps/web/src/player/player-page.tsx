import { skipToken, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { fetchSyncedLyrics } from "./fetch-synced-lyrics";
import { Player } from "./player";

export const PlayerPage = ({ songId }: { songId: string }) => {
  const { t } = useTranslation();
  const song = useQuery({ queryKey: ["songs", songId], queryFn: () => api.getSong(songId) });
  const sources = useQuery({
    queryKey: ["playback-sources", songId],
    queryFn: () => api.getPlaybackSources(songId),
    // A refetch could return new signed URLs and restart the audio mid-song.
    staleTime: Infinity,
  });
  const lyricsUrl = sources.data?.syncedLyricsUrl;
  const lyrics = useQuery({
    queryKey: ["synced-lyrics", lyricsUrl],
    queryFn: lyricsUrl ? () => fetchSyncedLyrics(lyricsUrl) : skipToken,
    // D29: a new timing edit is a new file, so a URL's content never changes.
    staleTime: Infinity,
  });

  if (song.isError || sources.isError || lyrics.isError) {
    return <p role="alert">{t("player.loadError")}</p>;
  }
  if (!song.data || !sources.data || !lyrics.data) {
    return <p className="text-ink-muted">{t("player.loading")}</p>;
  }

  return (
    <article className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold">{song.data.title}</h1>
        <p className="text-ink-muted">{song.data.artist}</p>
      </header>
      <Player sources={sources.data} lyrics={lyrics.data} />
    </article>
  );
};
