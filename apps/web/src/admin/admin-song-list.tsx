import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { adminSongsQuery } from "./admin-songs-query";

export const AdminSongList = () => {
  const { t } = useTranslation();
  const songs = useQuery(adminSongsQuery);

  if (songs.isPending) return <p className="text-ink-muted">{t("admin.songs.loading")}</p>;
  if (songs.isError) return <p role="alert">{t("admin.songs.loadError")}</p>;

  return (
    <ul className="divide-y divide-line">
      {songs.data.map((song) => (
        <li key={song.id} className="py-3">
          <Link
            to="/admin/songs/$songId"
            params={{ songId: song.id }}
            className="block font-medium underline"
          >
            {song.title}
          </Link>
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
