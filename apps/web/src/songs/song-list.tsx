import type { Language, Song } from "@ca-ra/supabase-api";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { memo } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { formatTime } from "../ui/format-time";
import { favoritesQuery } from "./favorites-query";
import { Thumbnail } from "./thumbnail";

const cardLayouts = {
  // A row on phones, a card from 40rem.
  responsive: "flex items-center gap-3 py-3 sm:flex-col sm:items-stretch sm:gap-2 sm:py-0",
  // The shelf clips what is outside it: the focus ring goes inside the card.
  card: "flex flex-col gap-2 focus-visible:-outline-offset-2",
} as const;
const thumbnailBoxes = { responsive: "w-28 sm:w-full", card: "w-full" } as const;

/** A song as a card (a row on phones unless `layout="card"`), linking to its player. */
export const SongCard = ({
  song,
  priority = false,
  layout = "responsive",
}: {
  song: Song;
  priority?: boolean;
  layout?: keyof typeof cardLayouts;
}) => (
  <Link to="/songs/$songId" params={{ songId: song.id }} className={`group ${cardLayouts[layout]}`}>
    {/* About 16rem wide in the grid's 3–4 columns, 7rem as a phone row. */}
    <span className={`relative shrink-0 overflow-hidden rounded-xl ${thumbnailBoxes[layout]}`}>
      <Thumbnail
        thumbnail={song.thumbnail}
        sizes="(min-width: 40rem) 16rem, 7rem"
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
    <ul className="divide-y divide-line sm:grid sm:grid-cols-3 sm:gap-x-5 sm:gap-y-8 sm:divide-y-0 lg:grid-cols-4">
      {shown.map((song, index) => (
        <li key={song.id}>
          {/* The first row is on screen at once: load it first. */}
          <SongCard song={song} priority={index < 4} />
        </li>
      ))}
    </ul>
  );
});
