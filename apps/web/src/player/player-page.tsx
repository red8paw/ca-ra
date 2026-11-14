import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { Thumbnail } from "../songs/thumbnail";
import { CoverBackground } from "./cover-background";
import { Player } from "./player";
import { SongActions } from "./song-actions";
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
    // data-wide: the root layout widens for the player (D52).
    <article
      data-wide
      className="grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-center md:gap-12"
    >
      <CoverBackground src={song.data.thumbnail.src} />
      <header className="flex items-center gap-4 md:flex-col md:gap-5">
        {/* D52: a square crop of the 16:9 thumbnail, which fills the square's height. */}
        <div className="relative aspect-square w-20 shrink-0 overflow-hidden rounded-lg shadow-2xl md:w-full md:max-w-80">
          <Thumbnail
            thumbnail={song.data.thumbnail}
            sizes="(min-width: 768px) 320px, 160px"
            priority
            className="absolute top-0 left-1/2 h-full -translate-x-1/2"
          />
        </div>
        <div className="flex min-w-0 flex-1 items-center justify-between gap-2 md:w-full md:max-w-80 md:flex-col md:gap-3">
          <div className="min-w-0 md:w-full md:text-center">
            <h1 className="truncate text-xl font-bold md:text-lg">{song.data.title}</h1>
            <p className="truncate text-ink/70">{song.data.artist}</p>
          </div>
          <SongActions />
        </div>
      </header>
      <Player sources={sources.data} lyrics={lyrics.data} />
    </article>
  );
};
