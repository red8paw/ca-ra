import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { memo } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";

// memo: the home page renders again on every key in the search box. With 1000 songs that cost
// 40–100 ms per key at 6× CPU slowdown; with memo, one frame (D44).
export const SongList = memo(() => {
  const { t } = useTranslation();
  const songs = useQuery({ queryKey: ["songs"], queryFn: api.listSongs });

  if (songs.isPending) return <p className="text-ink-muted">{t("songs.loading")}</p>;
  if (songs.isError) return <p role="alert">{t("songs.loadError")}</p>;

  return (
    <ul className="divide-y divide-line">
      {songs.data.map((song) => (
        <li key={song.id}>
          <Link to="/songs/$songId" params={{ songId: song.id }} className="block py-3">
            <span className="block font-medium">{song.title}</span>
            <span className="block text-sm text-ink-muted">{song.artist}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
});
