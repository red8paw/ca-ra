import { useQuery } from "@tanstack/react-query";
import { memo, useId } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { favoritesQuery } from "./favorites-query";
import { SongCard } from "./song-list";

/** The user's starred songs above the full list (D53); nothing when there are none. memo: see SongList. */
export const FavoriteSongs = memo(() => {
  const { t } = useTranslation();
  const id = useId();
  const songs = useQuery({ queryKey: ["songs"], queryFn: api.listSongs });
  const favorites = useQuery(favoritesQuery);

  // From the published list: a starred song that was unpublished drops out.
  const ids = new Set(favorites.data);
  const starred = songs.data?.filter((song) => ids.has(song.id)) ?? [];
  if (starred.length === 0) return null;

  return (
    <section aria-labelledby={id} className="mb-8">
      <h2 id={id} className="mb-4 text-lg font-semibold">
        {t("songs.favorites")}
      </h2>
      <ul className="divide-y divide-line sm:grid sm:grid-cols-3 sm:gap-x-4 sm:gap-y-6 sm:divide-y-0">
        {starred.map((song, index) => (
          <li key={song.id}>
            {/* The first row on the page: its first images load first (D50). */}
            <SongCard song={song} priority={index < 3} />
          </li>
        ))}
      </ul>
    </section>
  );
});
