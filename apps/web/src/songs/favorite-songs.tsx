import { useQuery } from "@tanstack/react-query";
import { memo, useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { headerIconButton } from "../components/controls";
import { SectionHeading } from "../components/section-heading";
import { favoritesQuery } from "./favorites-query";
import { SongCard } from "./song-list";

/** Whether the shelf is scrolled to its start and to its end (both when it fits). */
const edgesOf = (list: HTMLElement) => ({
  start: list.scrollLeft <= 1,
  end: list.scrollLeft + list.clientWidth >= list.scrollWidth - 1,
});

/** The user's starred songs above the full list (D53); nothing when there are none. memo: see SongList. */
export const FavoriteSongs = memo(() => {
  const { t } = useTranslation();
  const id = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  const songs = useQuery({ queryKey: ["songs"], queryFn: api.listSongs });
  const favorites = useQuery(favoritesQuery);

  // From the published list: a starred song that was unpublished drops out.
  const ids = new Set(favorites.data);
  const starred = songs.data?.filter((song) => ids.has(song.id)) ?? [];
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    // A resize (or more favourites) can make the row fit, or stop fitting.
    const observer = new ResizeObserver(() => setEdges(edgesOf(list)));
    observer.observe(list);
    // Chrome doesn't scroll a focused card in when a sliver of it shows.
    const reveal = (event: FocusEvent) => {
      if (event.target instanceof Element)
        event.target.scrollIntoView({ block: "nearest", inline: "nearest" });
    };
    list.addEventListener("focusin", reveal);
    return () => {
      observer.disconnect();
      list.removeEventListener("focusin", reveal);
    };
  }, [starred.length]);

  if (starred.length === 0) return null;

  return (
    <section aria-labelledby={id} className="mb-10">
      <div className="mb-4 flex items-center justify-between">
        <SectionHeading id={id} marker="yellow">
          {t("songs.favorites")}
        </SectionHeading>
        {/* For a mouse without a sideways wheel; hidden when the row fits. Keyboards Tab through the cards
            (the list scrolls them in), so these stay out of the Tab order and the screen reader. */}
        <div
          aria-hidden
          className={`hidden gap-2 ${edges.start && edges.end ? "" : "any-pointer-fine:flex"}`}
        >
          {([-1, 1] as const).map((direction) => (
            <button
              key={direction}
              type="button"
              tabIndex={-1}
              aria-label={t(direction < 0 ? "songs.scrollBack" : "songs.scrollForward")}
              disabled={direction < 0 ? edges.start : edges.end}
              // No `behavior`: the list's CSS decides (smooth, unless reduced motion).
              onClick={() =>
                listRef.current?.scrollBy({ left: direction * listRef.current.clientWidth * 0.8 })
              }
              className={`${headerIconButton} disabled:opacity-30`}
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
          the screen's edges, so the next card peeks out. The padding leaves room for a card's lift, tilt and
          shadow on hover (a scrolling box clips them). */}
      <ul
        ref={listRef}
        onScroll={(event) => setEdges(edgesOf(event.currentTarget))}
        className="-mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pt-2 pb-4 motion-safe:scroll-smooth sm:-mx-2 sm:gap-6 sm:scroll-px-2 sm:px-2"
      >
        {starred.map((song, index) => (
          // As wide as a grid card (3 columns, 4 from 1024 px; gap 1.5rem): the shelf reads as the grid's
          // first row.
          <li
            key={song.id}
            className="w-40 shrink-0 snap-start sm:w-[calc((100%-3rem)/3)] lg:w-[calc((100%-4.5rem)/4)]"
          >
            {/* The first row on the page: its first images load first (D50). */}
            <SongCard song={song} priority={index < 2} layout="card" />
          </li>
        ))}
      </ul>
    </section>
  );
});
