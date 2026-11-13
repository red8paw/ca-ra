import { createFileRoute, useLocation } from "@tanstack/react-router";
import { z } from "zod";
import { SearchBox } from "../search/search-box";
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
      <SearchBox
        key={historyIndex}
        initialQuery={q}
        // replace: one history entry per search, not per key.
        onQueryChange={(query) =>
          void navigate({ search: { q: query || undefined }, replace: true })
        }
      />
      <SongList />
    </>
  );
};

export const Route = createFileRoute("/")({
  validateSearch: homeSearchSchema,
  component: HomePage,
});
