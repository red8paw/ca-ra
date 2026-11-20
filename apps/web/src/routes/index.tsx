import { languages } from "@ca-ra/supabase-api";
import { createFileRoute, Link, useLocation } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { StartRoomCard } from "../rooms/start-room-card";
import { SearchBox } from "../search/search-box";
import { FavoriteSongs } from "../songs/favorite-songs";
import { Greeting } from "../songs/greeting";
import { SongList } from "../songs/song-list";
import { loadSongView, saveSongView } from "../songs/song-view";
import { SongViewToggle } from "../songs/song-view-toggle";
import { segment, segmentGroup } from "../components/controls";
import { SectionHeading } from "../components/section-heading";
import { useDocumentTitle } from "../ui/use-document-title";

// D21: the URL is user input. A bad `q` becomes no query, not an error page.
// The router reads values as JSON, so a typed `?q=3107` (a song title) arrives as a number.
// INTERVIEW: shareable state lives in the URL (?q=…&lang=…): reload, back and a shared link keep the search. zod + .catch: a bad URL never crashes.
const homeSearchSchema = z.object({
  q: z
    .union([z.string(), z.number().transform(String)])
    .optional()
    .catch(undefined),
  lang: z.enum(languages).optional().catch(undefined),
});

// oxlint-disable-next-line react/only-export-components -- a route file exports `Route` with its component (D38)
const HomePage = () => {
  const { t } = useTranslation();
  useDocumentTitle(t("pageTitle.songs"));
  const navigate = Route.useNavigate();
  const [view, setView] = useState(loadSongView);
  // Typing uses replace, which keeps the history index; a push (the logo, Back) changes it.
  // A new key builds a fresh box that reads `q` again. Both come from one location:
  // Route.useSearch() updates one render after the location, so the box would get the old `q`.
  const { historyIndex, q, lang } = useLocation({
    select: (location) => {
      const search = homeSearchSchema.parse(location.search);
      return { historyIndex: location.state.__TSR_index, q: search.q ?? "", lang: search.lang };
    },
  });
  return (
    <>
      {/* D68: search first (what most visits are for), the room card beside it on wide screens, under it on smaller
          ones. */}
      <div className="mt-6 mb-14 grid gap-10 sm:mt-10 lg:mt-14 lg:mb-20 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-12">
        <div>
          <Greeting />
          <h1 className="mb-5 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
            {t("songs.title")}
          </h1>
          {/* A search box as wide as a sentence, not the page. */}
          <div className="max-w-2xl">
            <SearchBox
              key={historyIndex}
              initialQuery={q}
              // replace: one history entry per search, not per key.
              onQueryChange={(query) =>
                void navigate({
                  search: (prev) => ({ ...prev, q: query || undefined }),
                  replace: true,
                  // Not on every key: a transition would hold the page while the user types.
                  viewTransition: false,
                })
              }
            />
          </div>
        </div>
        <StartRoomCard />
      </div>
      <FavoriteSongs />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <SectionHeading marker="pink">{t("songs.all")}</SectionHeading>
        {/* The language filter lives in the URL, like the admin filters (D49). */}
        <div className="flex flex-wrap items-center gap-3">
          <nav aria-label={t("songs.language")} className={segmentGroup}>
            {([undefined, ...languages] as const).map((language) => (
              <Link
                key={language ?? "all"}
                to="/"
                search={(prev) => ({ ...prev, lang: language })}
                // Active only on its own language: "All" (lang undefined) isn't a match for ?lang=vi.
                activeOptions={{ explicitUndefined: true }}
                // Stay where the list is (a phone has scrolled past the search).
                resetScroll={false}
                className={segment}
              >
                {t(`songs.languages.${language ?? "all"}`)}
              </Link>
            ))}
          </nav>
          <SongViewToggle
            view={view}
            onChange={(next) => {
              setView(next);
              saveSongView(next);
            }}
          />
        </div>
      </div>
      <SongList language={lang} view={view} />
    </>
  );
};

export const Route = createFileRoute("/")({
  validateSearch: homeSearchSchema,
  component: HomePage,
});
