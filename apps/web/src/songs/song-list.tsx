import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { memo } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { Thumbnail } from "./thumbnail";

// memo: the home page renders again on every key in the search box. With 1000 songs that cost
// 40–100 ms per key at 6× CPU slowdown; with memo, one frame (D44).
export const SongList = memo(() => {
  const { t } = useTranslation();
  const songs = useQuery({ queryKey: ["songs"], queryFn: api.listSongs });

  if (songs.isPending) return <p className="text-ink-muted">{t("songs.loading")}</p>;
  if (songs.isError) return <p role="alert">{t("songs.loadError")}</p>;

  return (
    <ul className="divide-y divide-line sm:grid sm:grid-cols-3 sm:gap-x-4 sm:gap-y-6 sm:divide-y-0">
      {songs.data.map((song, index) => (
        <li key={song.id}>
          <Link
            to="/songs/$songId"
            params={{ songId: song.id }}
            className="group flex items-center gap-3 py-3 sm:flex-col sm:items-stretch sm:gap-2 sm:py-0"
          >
            {/* The first rows are on screen at once: load them first. 3 columns of ~15rem from 40rem. */}
            <Thumbnail
              thumbnail={song.thumbnail}
              sizes="(min-width: 40rem) 15rem, 7rem"
              priority={index < 3}
              className="w-28 transition-transform group-hover:scale-[1.02] motion-reduce:transition-none sm:w-full"
            />
            <span className="min-w-0">
              <span className="block truncate font-medium">{song.title}</span>
              <span className="block truncate text-sm text-ink-muted">{song.artist}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
});
