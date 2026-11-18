import type { Language, Song } from "@ca-ra/supabase-api";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { memo, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { Alert } from "../components/alert";
import { secondaryButton } from "../components/controls";
import { formatTime } from "../ui/format-time";
import { favoritesQuery } from "./favorites-query";
import type { SongView } from "./song-view";
import { Thumbnail } from "./thumbnail";

const cardLayouts = {
  // The shelf clips what is outside it: the focus ring goes inside the card.
  card: "flex flex-col gap-3 focus-visible:-outline-offset-2",
  row: "flex items-center gap-4 px-2 py-3 transition-colors hover:bg-ink/5",
} as const;
// D66: the picture in an ink frame. A card lifts and tilts on hover, its hard shadow growing (movement only without
// reduced motion).
const frames = {
  card: "w-full shadow-hard-sm group-hover:shadow-hard group-focus-visible:shadow-hard motion-safe:group-hover:-translate-y-1 motion-safe:group-hover:-rotate-1",
  row: "w-28",
} as const;
// About 16rem wide in the grid's 3–4 columns, half the screen in a phone's 2; 7rem as a row.
const thumbnailSizes = { card: "(min-width: 40rem) 16rem, 50vw", row: "7rem" } as const;

/** A song as a card or a row, linking to its player. The length is the last text: the link's name ends with it. */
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
    <span
      className={`relative shrink-0 overflow-hidden border-2 border-ink bg-line motion-safe:transition-[translate,rotate,box-shadow] motion-safe:duration-200 ${frames[layout]}`}
    >
      <Thumbnail
        thumbnail={song.thumbnail}
        sizes={thumbnailSizes[layout]}
        priority={priority}
        className="w-full"
      />
      {/* A play badge on hover / keyboard focus: the card opens the player. */}
      <span className="absolute inset-0 m-auto hidden size-12 scale-75 place-items-center motion-reduce:scale-100 rounded-full border-2 border-ink bg-pink text-on-pop opacity-0 transition-[opacity,scale] group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100 sm:grid">
        <svg viewBox="0 0 24 24" className="ml-0.5 size-5" fill="currentColor" aria-hidden>
          <path d="M8 5.5v13l11-6.5z" />
        </svg>
      </span>
    </span>
    <span className="min-w-0 flex-1">
      <span className="block truncate font-bold">{song.title}</span>
      <span className="block truncate text-sm text-ink-muted">
        {song.artist}
        {layout === "card" ? ` · ${formatTime(song.durationSeconds)}` : null}
      </span>
    </span>
    {layout === "row" ? (
      <span className="shrink-0 text-sm font-bold text-ink-muted tabular-nums">
        {formatTime(song.durationSeconds)}
      </span>
    ) : null}
  </Link>
);

const gridGap = 24;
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
              className={`absolute top-0 ${view === "list" ? "border-b-2 border-ink/10" : ""}`}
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

/** The grid's shape while the songs load: eight empty cards, so the page doesn't jump when they come. */
const SongsLoading = () => {
  const { t } = useTranslation();
  return (
    <output className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
      <span className="sr-only">{t("songs.loading")}</span>
      {Array.from({ length: 8 }, (_, i) => (
        <span key={i} aria-hidden className="grid gap-3 motion-safe:animate-pulse">
          <span className="aspect-video border-2 border-ink/15 bg-ink/5" />
          <span className="h-4 w-3/4 bg-ink/10" />
          <span className="h-3 w-1/2 bg-ink/10" />
        </span>
      ))}
    </output>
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
    return <SongsLoading />;
  if (songs.isError)
    return (
      <Alert
        title={t("songs.loadError.title")}
        action={
          <button
            type="button"
            onClick={() => void songs.refetch()}
            disabled={songs.isFetching}
            className={secondaryButton}
          >
            {t("songs.tryAgain")}
          </button>
        }
      >
        {t("songs.loadError.hint")}
      </Alert>
    );

  const shown = songs.data.filter((song) => language === undefined || song.language === language);
  if (shown.length === 0)
    return (
      <p className="border-2 border-dashed border-ink/30 px-6 py-12 text-center text-ink-muted">
        {t("songs.none")}
      </p>
    );
  return <VirtualSongs songs={shown} view={view} />;
});
