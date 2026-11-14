import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { refetchWhileActive } from "./refetch";

export const AdminSongList = () => {
  const { t } = useTranslation();
  const songs = useQuery({
    queryKey: ["admin", "songs"],
    queryFn: () => api.listAdminSongs(),
    refetchInterval: (query) =>
      refetchWhileActive(query.state.data?.map((song) => song.currentJob?.status) ?? []),
  });

  if (songs.isPending) return <p className="text-ink-muted">{t("admin.songs.loading")}</p>;
  if (songs.isError) return <p role="alert">{t("admin.songs.loadError")}</p>;

  return (
    <ul className="divide-y divide-line">
      {songs.data.map((song) => (
        <li key={song.id} className="py-3">
          <span className="block font-medium">{song.title}</span>
          <span className="block text-sm text-ink-muted">
            {song.artist} · {t(`admin.stages.${song.stage}`)}
            {song.currentJob && ` · ${t(`admin.jobStatuses.${song.currentJob.status}`)}`}
          </span>
          {song.currentJob?.error && <span className="block text-sm">{song.currentJob.error}</span>}
        </li>
      ))}
    </ul>
  );
};
