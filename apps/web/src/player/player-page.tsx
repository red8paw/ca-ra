import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { Thumbnail } from "../songs/thumbnail";
import { Player } from "./player";
import { usePlayback } from "./use-playback";

export const PlayerPage = ({ songId }: { songId: string }) => {
  const { t } = useTranslation();
  const song = useQuery({ queryKey: ["songs", songId], queryFn: () => api.getSong(songId) });
  const { sources, lyrics } = usePlayback(songId);

  if (song.isError || sources.isError || lyrics.isError) {
    return <p role="alert">{t("player.loadError")}</p>;
  }
  if (!song.data || !sources.data || !lyrics.data) {
    return <p className="text-ink-muted">{t("player.loading")}</p>;
  }

  return (
    <article className="space-y-4">
      <header className="flex items-center gap-4">
        <Thumbnail thumbnail={song.data.thumbnail} sizes="128px" priority className="w-32" />
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">{song.data.title}</h1>
          <p className="text-ink-muted">{song.data.artist}</p>
        </div>
      </header>
      <Player sources={sources.data} lyrics={lyrics.data} />
    </article>
  );
};
