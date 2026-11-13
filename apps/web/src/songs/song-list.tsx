import { useQuery } from "@tanstack/react-query";
import { useApi } from "../api/use-api";

export const SongList = () => {
  const api = useApi();
  const songs = useQuery({ queryKey: ["songs"], queryFn: api.listSongs });

  if (songs.isPending) return <p className="text-ink-muted">Loading songs…</p>;
  if (songs.isError) return <p role="alert">Could not load songs.</p>;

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
