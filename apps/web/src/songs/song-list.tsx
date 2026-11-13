import { useQuery } from "@tanstack/react-query";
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
        <li key={song.id} className="py-3">
          <p className="font-medium">{song.title}</p>
          <p className="text-sm text-ink-muted">{song.artist}</p>
        </li>
      ))}
    </ul>
  );
};
