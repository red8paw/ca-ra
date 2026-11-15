import { useQuery } from "@tanstack/react-query";
import { memo, useId, useRef } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { iconButton } from "../ui/controls";
import { favoritesQuery } from "./favorites-query";
import { SongCard } from "./song-list";

/** The user's starred songs above the full list (D53); nothing when there are none. memo: see SongList. */
export const FavoriteSongs = memo(() => {
  const { t } = useTranslation();
  const id = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const songs = useQuery({ queryKey: ["songs"], queryFn: api.listSongs });
  const favorites = useQuery(favoritesQuery);

  // From the published list: a starred song that was unpublished drops out.
  const ids = new Set(favorites.data);
  const starred = songs.data?.filter((song) => ids.has(song.id)) ?? [];
  if (starred.length === 0) return null;

  return (
    <section aria-labelledby={id} className="mb-10">
      <div className="mb-4 flex items-center justify-between">
        <h2 id={id} className="text-lg font-semibold">
          {t("songs.favorites")}
        </h2>
        {/* For a mouse without a sideways wheel. Keyboards Tab through the cards (the browser scrolls them in),
            so these stay out of the Tab order and the screen reader. */}
        <div aria-hidden className="hidden gap-1 any-pointer-fine:flex">
          {([-1, 1] as const).map((direction) => (
            <button
              key={direction}
              type="button"
              tabIndex={-1}
              aria-label={t(direction < 0 ? "songs.scrollBack" : "songs.scrollForward")}
              onClick={() =>
                listRef.current?.scrollBy({
                  left: direction * listRef.current.clientWidth * 0.8,
                  behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                    ? "instant"
                    : "smooth",
                })
              }
              className={iconButton}
            >
              <svg
                viewBox="0 0 24 24"
                className="size-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={direction < 0 ? "m15 6-6 6 6 6" : "m9 6 6 6-6 6"} />
              </svg>
            </button>
          ))}
        </div>
      </div>
      {/* A shelf that scrolls sideways: many favourites don't push "All songs" down. On a phone it runs to
          the screen's edges, so the next card peeks out. */}
      <ul
        ref={listRef}
        className="-mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:scroll-px-0 sm:px-0"
      >
        {starred.map((song, index) => (
          <li key={song.id} className="w-40 shrink-0 snap-start sm:w-56">
            {/* The first row on the page: its first images load first (D50). */}
            <SongCard song={song} priority={index < 4} layout="card" />
          </li>
        ))}
      </ul>
    </section>
  );
});
