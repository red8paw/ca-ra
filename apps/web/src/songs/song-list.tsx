import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";

export const SongList = () => {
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
};
