import { ApiError } from "@ca-ra/supabase-api";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { Thumbnail } from "../songs/thumbnail";
import { Alert } from "../components/alert";
import { secondaryButton } from "../components/controls";
import { NotFound } from "../components/not-found";
import { useDocumentTitle } from "../ui/use-document-title";
import { Player } from "./player";
import { SongActions } from "./song-actions";
import { SongBackground } from "./song-background";
import { useShapeColors } from "./song-colors";
import { usePlayback } from "./use-playback";

const placeholder = "bg-ink/10 motion-safe:animate-pulse";

/** The player's shape while the song loads: no layout shift when it arrives (CLS budget). */
const PlayerSkeleton = () => {
  const { t } = useTranslation();
  return (
    <output className="block space-y-4">
      <span className="sr-only">{t("player.loading")}</span>
      <div className="h-[var(--lyrics-height,60svh)] min-h-80 space-y-8 pt-[12svh]">
        {["w-3/4", "w-2/3", "w-1/2"].map((width) => (
          <div key={width} className={`h-8 ${width} ${placeholder}`} />
        ))}
      </div>
      <div className={`h-11 ${placeholder}`} />
      <div className={`h-10 w-72 ${placeholder}`} />
    </output>
  );
};

export const PlayerPage = ({
  songId,
  onEnded,
  withHeader = true,
}: {
  songId: string;
  onEnded?: () => void;
  // A room shows the song in its own panel.
  withHeader?: boolean;
}) => {
  const { t } = useTranslation();
  const song = useQuery({ queryKey: ["songs", songId], queryFn: () => api.getSong(songId) });
  const { sources, lyrics } = usePlayback(songId);
  const shapeColors = useShapeColors(song.data?.thumbnail.src);
  useDocumentTitle(song.data?.title);

  // An unknown or unpublished song (RLS hides it): say it isn't there, not that loading failed.
  if (song.error instanceof ApiError && song.error.code === "not_found") {
    return <NotFound title={t("player.notFound")} />;
  }
  if (song.isError || sources.isError || lyrics.isError) {
    return (
      <div className="grid justify-items-center py-24">
        <Alert
          title={t("player.loadError.title")}
          action={
            <Link to="/" className={`${secondaryButton} inline-block`}>
              {t("player.backToSongs")}
            </Link>
          }
        >
          {t("player.loadError.hint")}
        </Alert>
      </div>
    );
  }

  const player =
    sources.data && lyrics.data ? (
      <Player
        sources={sources.data}
        lyrics={lyrics.data}
        media={
          song.data && {
            title: song.data.title,
            artist: song.data.artist,
            artworkUrl: song.data.thumbnail.src,
          }
        }
        onEnded={onEnded}
      />
    ) : (
      <PlayerSkeleton />
    );
  const background = shapeColors && <SongBackground songId={songId} colors={shapeColors} />;

  if (!withHeader) {
    return (
      <article>
        {background}
        {player}
      </article>
    );
  }

  return (
    // D70: the player follows the theme, on the Memphis paper.
    // The cover column (280 px) starts at the header logo; the lyrics take the rest.
    <article className="grid gap-6 md:grid-cols-[17.5rem_minmax(0,1fr)] md:items-center md:gap-12">
      {background}
      {/* min-w-0: a grid item is at least as wide as its content, and the truncated title doesn't wrap. */}
      <header className="flex min-w-0 items-center gap-4 md:flex-col md:gap-5">
        {/* D52: a square crop of the 16:9 thumbnail, which fills the square's height. */}
        <div
          className={`relative aspect-square w-20 shrink-0 overflow-hidden border-2 border-ink shadow-hard-sm md:w-full md:shadow-hard-lg ${song.data ? "" : "bg-ink/10 motion-safe:animate-pulse"}`}
        >
          {song.data && (
            <Thumbnail
              thumbnail={song.data.thumbnail}
              sizes="(min-width: 768px) 280px, 160px"
              priority
              className="absolute top-0 left-1/2 h-full -translate-x-1/2"
            />
          )}
        </div>
        <div className="flex min-w-0 flex-1 items-center justify-between gap-2 md:w-full md:flex-col md:gap-3">
          {song.data ? (
            <div className="min-w-0 md:w-full md:text-center">
              <h1 className="truncate text-xl font-bold md:text-2xl">{song.data.title}</h1>
              <p className="truncate text-ink-muted">{song.data.artist}</p>
            </div>
          ) : (
            // The title and artist's height, so nothing moves when they arrive.
            <div className="grid h-13 w-full content-center gap-2 md:justify-items-center">
              <div className={`h-6 w-40 ${placeholder}`} />
              <div className={`h-4 w-24 ${placeholder}`} />
            </div>
          )}
          <SongActions songId={songId} />
        </div>
      </header>
      {player}
    </article>
  );
};
