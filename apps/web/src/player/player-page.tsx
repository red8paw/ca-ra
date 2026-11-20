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
import { SongBackground } from "./background/song-background";
import { useShapeColors } from "./background/song-colors";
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
  // A room shows the song in its own panel; in full screen the header shows anyway (D75).
  withHeader?: boolean;
}) => {
  const { t } = useTranslation();
  const song = useQuery({
    queryKey: ["songs", songId],
    queryFn: () => api.getSong(songId),
    staleTime: 5 * 60_000, // D80
  });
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
        // A new song starts a new player; the article stays, so full screen does too (D75).
        key={songId}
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

  return (
    // D70: the player follows the theme, on the Memphis paper.
    // The cover column (280 px) starts at the header logo; the lyrics take the rest.
    // D75: full screen shows the song only, the cover on top. The browser drops a max-width there: pad to the app's.
    <article
      className={`grid gap-6 fullscreen:flex fullscreen:flex-col fullscreen:px-[max(1.5rem,calc(50%-36rem))] fullscreen:py-6 ${withHeader ? "wide:grid-cols-[17.5rem_minmax(0,1fr)] wide:items-center wide:gap-12" : ""}`}
    >
      {shapeColors && <SongBackground songId={songId} colors={shapeColors} />}
      {/* min-w-0: a grid item is at least as wide as its content, and the truncated title doesn't wrap. */}
      <header
        className={`${withHeader ? "flex" : "hidden fullscreen:flex"} min-w-0 items-center gap-4 wide:flex-col wide:gap-5`}
      >
        {/* D52: a square crop of the 16:9 thumbnail, which fills the square's height. */}
        <div
          className={`relative aspect-square w-20 shrink-0 overflow-hidden border-2 border-ink shadow-hard-sm wide:w-full wide:shadow-hard-lg ${song.data ? "" : "bg-ink/10 motion-safe:animate-pulse"}`}
        >
          {song.data && (
            <Thumbnail
              // A new song gets a new image: no load state left from the last one (the room keeps this page).
              key={song.data.thumbnail.src}
              thumbnail={song.data.thumbnail}
              // The 16:9 image fills the square's height (17.5rem wide, 5rem on phones), so it's 16/9 as wide.
              sizes="(min-width: 48rem) calc(17.5rem * 16 / 9), calc(5rem * 16 / 9)"
              priority
              className="absolute top-0 left-1/2 h-full -translate-x-1/2"
            />
          )}
        </div>
        <div className="flex min-w-0 flex-1 items-center justify-between gap-2 wide:w-full wide:flex-col wide:gap-3">
          {song.data ? (
            <div className="min-w-0 wide:w-full wide:text-center">
              <h1 className="truncate text-xl font-bold wide:text-2xl">{song.data.title}</h1>
              <p className="truncate text-ink-muted">{song.data.artist}</p>
            </div>
          ) : (
            // The title and artist's height, so nothing moves when they arrive.
            <div className="grid h-13 w-full content-center gap-2 wide:justify-items-center">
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
