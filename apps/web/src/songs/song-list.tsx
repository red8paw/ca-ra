import type { Language, Song } from "@ca-ra/supabase-api";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { memo } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { formatTime } from "../ui/format-time";
import { favoritesQuery } from "./favorites-query";
import { Thumbnail } from "./thumbnail";

/** A song as a card (a row on phones), linking to its player. */
export const SongCard = ({ song, priority = false }: { song: Song; priority?: boolean }) => (
  <Link
    to="/songs/$songId"
    params={{ songId: song.id }}
    className="group flex items-center gap-3 py-3 sm:flex-col sm:items-stretch sm:gap-2 sm:py-0"
  >
    {/* The first rows are on screen at once: load them first. 3 columns of ~15rem from 40rem. */}
    <span className="relative w-28 shrink-0 overflow-hidden rounded-xl sm:w-full">
      <Thumbnail
        thumbnail={song.thumbnail}
        sizes="(min-width: 40rem) 15rem, 7rem"
        priority={priority}
        className="w-full transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
      />
      {/* A play badge on hover / keyboard focus: the card opens the player. */}
      <span className="absolute right-2 bottom-2 hidden size-10 place-items-center rounded-full bg-accent text-bg opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 sm:grid">
        <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
          <path d="M8 5.5v13l11-6.5z" />
        </svg>
      </span>
    </span>
    <span className="min-w-0">
      <span className="block truncate font-semibold">{song.title}</span>
      <span className="block truncate text-sm text-ink-muted">
        {song.artist} · {formatTime(song.durationSeconds)}
      </span>
    </span>
  </Link>
);

// memo: the home page renders again on every key in the search box. With 1000 songs that cost
// 40–100 ms per key at 6× CPU slowdown; with memo, one frame (D44).
export const SongList = memo(({ language }: { language?: Language }) => {
  const { t } = useTranslation();
  const songs = useQuery({ queryKey: ["songs"], queryFn: api.listSongs });
  // The favourites row goes above this list: wait for it too, so it can't push the list down (CLS). Only for
  // its first try: retries after a failure take seconds, and the songs matter more than the row.
  const favorites = useQuery(favoritesQuery);

  if (songs.isPending || (favorites.isPending && favorites.failureCount === 0))
    return <p className="text-ink-muted">{t("songs.loading")}</p>;
  if (songs.isError) return <p role="alert">{t("songs.loadError")}</p>;

  const shown = songs.data.filter((song) => language === undefined || song.language === language);
  if (shown.length === 0) return <p className="text-ink-muted">{t("songs.none")}</p>;
  return (
    <ul className="divide-y divide-line sm:grid sm:grid-cols-3 sm:gap-x-4 sm:gap-y-6 sm:divide-y-0">
      {shown.map((song, index) => (
        <li key={song.id}>
          <SongCard song={song} priority={index < 3} />
        </li>
      ))}
    </ul>
  );
});
