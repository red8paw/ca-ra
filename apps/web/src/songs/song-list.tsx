import type { Language, Song } from "@ca-ra/supabase-api";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { memo, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { formatTime } from "../ui/format-time";
import { favoritesQuery } from "./favorites-query";
import type { SongView } from "./song-view";
import { Thumbnail } from "./thumbnail";

const cardLayouts = {
  // The shelf clips what is outside it: the focus ring goes inside the card.
  card: "flex flex-col gap-2 focus-visible:-outline-offset-2",
  row: "flex items-center gap-3 py-3",
} as const;
const thumbnailBoxes = { card: "w-full", row: "w-28" } as const;
// About 16rem wide in the grid's 3–4 columns, half the screen in a phone's 2; 7rem as a row.
const thumbnailSizes = { card: "(min-width: 40rem) 16rem, 50vw", row: "7rem" } as const;

/** A song as a card or a row, linking to its player. */
export const SongCard = ({
  song,
  priority = false,
  layout,
}: {
  song: Song;
  priority?: boolean;
  layout: keyof typeof cardLayouts;
}) => (
  <Link to="/songs/$songId" params={{ songId: song.id }} className={`group ${cardLayouts[layout]}`}>
    <span className={`relative shrink-0 overflow-hidden rounded-xl ${thumbnailBoxes[layout]}`}>
      <Thumbnail
        thumbnail={song.thumbnail}
        sizes={thumbnailSizes[layout]}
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

const gridGap = 20;
// The favourites shelf's breakpoints (Tailwind sm and lg), so its cards are as wide as a row's. Media queries,
// not the list's width: the page padding changes at sm, so one width can be on either side of it.
const gridColumns = () =>
  matchMedia("(min-width: 64rem)").matches ? 4 : matchMedia("(min-width: 40rem)").matches ? 3 : 2;

/**
 * D60: only the rows near the screen are in the DOM, whatever the number of songs. The page scrolls (the window
 * virtualizer); each `li` is placed by hand, and the first card of a row gives the row's height.
 */
const VirtualSongs = ({ songs, view }: { songs: Song[]; view: SongView }) => {
  const listRef = useRef<HTMLUListElement>(null);
  const [box, setBox] = useState({ width: 0, top: 0, columns: 2 });
  // Before paint: the first frame already has the right number of columns (no layout shift).
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () =>
      setBox({
        width: list.clientWidth,
        top: list.getBoundingClientRect().top + window.scrollY,
        // Crossing a breakpoint changes the page padding, so the list's size changes too.
        columns: gridColumns(),
      });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  const columns = view === "grid" ? box.columns : 1;
  const gap = view === "grid" ? gridGap : 0;
  const cardWidth = Math.max(0, (box.width - (columns - 1) * gap) / columns);
  // oxlint-disable-next-line react/incompatible-library -- no React Compiler in the build; the virtualizer re-renders this component on scroll
  const virtualizer = useWindowVirtualizer({
    count: Math.ceil(songs.length / columns),
    // Until a row is measured: a 16:9 picture and two lines of text, or a list row.
    estimateSize: () => (view === "grid" ? (cardWidth * 9) / 16 + 52 : 88),
    // A new view or width gets new keys, so no row keeps a height measured for the old layout.
    getItemKey: (row) => `${view}-${columns}-${row}`,
    gap: view === "grid" ? 32 : 0,
    overscan: 3,
    scrollMargin: box.top,
  });

  return (
    <ul ref={listRef} className="relative" style={{ height: virtualizer.getTotalSize() }}>
      {virtualizer.getVirtualItems().flatMap((row) =>
        songs.slice(row.index * columns, (row.index + 1) * columns).map((song, column) => {
          const index = row.index * columns + column;
          return (
            <li
              key={song.id}
              ref={column === 0 ? virtualizer.measureElement : undefined}
              data-index={row.index}
              // Screen readers only see the rendered songs: tell them where this one is in the whole list.
              aria-setsize={songs.length}
              aria-posinset={index + 1}
              className={`absolute top-0 ${view === "list" ? "border-b border-line" : ""}`}
              style={{
                left: column * (cardWidth + gap),
                width: cardWidth,
                transform: `translateY(${row.start - virtualizer.options.scrollMargin}px)`,
              }}
            >
              {/* The first row is on screen at once: load it first. */}
              <SongCard
                song={song}
                priority={index < 4}
                layout={view === "grid" ? "card" : "row"}
              />
            </li>
          );
        }),
      )}
    </ul>
  );
};

// memo: the home page renders again on every key in the search box. With 1000 songs that cost
// 40–100 ms per key at 6× CPU slowdown; with memo, one frame (D44).
export const SongList = memo(({ language, view }: { language?: Language; view: SongView }) => {
  const { t } = useTranslation();
  // gcTime: the player doesn't read the songs, so after 5 minutes of singing they would be dropped. Back would
  // then find a short "Loading" page and lose its scroll position (D60).
  const songs = useQuery({ queryKey: ["songs"], queryFn: api.listSongs, gcTime: Infinity });
  // The favourites row goes above this list: wait for it too, so it can't push the list down (CLS). Only for
  // its first try: retries after a failure take seconds, and the songs matter more than the row.
  const favorites = useQuery(favoritesQuery);

  if (songs.isPending || (favorites.isPending && favorites.failureCount === 0))
    return <p className="text-ink-muted">{t("songs.loading")}</p>;
  if (songs.isError)
    return (
      <p role="alert" className="text-danger">
        {t("songs.loadError")}
      </p>
    );

  const shown = songs.data.filter((song) => language === undefined || song.language === language);
  if (shown.length === 0) return <p className="text-ink-muted">{t("songs.none")}</p>;
  return <VirtualSongs songs={shown} view={view} />;
});
