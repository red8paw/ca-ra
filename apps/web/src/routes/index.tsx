import { createFileRoute, useLocation } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { SearchBox } from "../search/search-box";
import { FavoriteSongs } from "../songs/favorite-songs";
import { SongList } from "../songs/song-list";

// D21: the URL is user input. A bad `q` becomes no query, not an error page.
// The router reads values as JSON, so a typed `?q=3107` (a song title) arrives as a number.
const homeSearchSchema = z.object({
  q: z
    .union([z.string(), z.number().transform(String)])
    .optional()
    .catch(undefined),
});

// oxlint-disable-next-line react/only-export-components -- a route file exports `Route` with its component (D38)
const HomePage = () => {
  const { t } = useTranslation();
  const navigate = Route.useNavigate();
  // Typing uses replace, which keeps the history index; a push (the logo, Back) changes it.
  // A new key builds a fresh box that reads `q` again. Both come from one location:
  // Route.useSearch() updates one render after the location, so the box would get the old `q`.
  const { historyIndex, q } = useLocation({
    select: (location) => ({
      historyIndex: location.state.__TSR_index,
      q: homeSearchSchema.parse(location.search).q ?? "",
    }),
  });
  return (
    <>
      <h1 className="mt-4 mb-5 text-3xl font-bold tracking-tight sm:mt-8 sm:text-4xl">
        {t("songs.title")}
      </h1>
      <SearchBox
        key={historyIndex}
        initialQuery={q}
        // replace: one history entry per search, not per key.
        onQueryChange={(query) =>
          void navigate({ search: { q: query || undefined }, replace: true })
        }
      />
      <FavoriteSongs />
      <h2 className="mb-4 text-lg font-semibold">{t("songs.all")}</h2>
      <SongList />
    </>
  );
};

export const Route = createFileRoute("/")({
  validateSearch: homeSearchSchema,
  component: HomePage,
});
