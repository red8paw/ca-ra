import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { SearchBox } from "../search/search-box";
import { SongList } from "../songs/song-list";

// D21: the URL is user input. A bad `q` becomes no query, not an error page.
const homeSearchSchema = z.object({ q: z.string().optional().catch(undefined) });

// oxlint-disable-next-line react/only-export-components -- a route file exports `Route` with its component (D38)
const HomePage = () => {
  const { q = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <>
      <SearchBox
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
