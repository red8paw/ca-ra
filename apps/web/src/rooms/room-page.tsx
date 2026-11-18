import { ApiError, type Song } from "@ca-ra/supabase-api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { useProfile } from "../auth/use-profile";
import { PlayerPage } from "../player/player-page";
import { SearchBox } from "../search/search-box";
import { Thumbnail } from "../songs/thumbnail";
import { secondaryButton } from "../components/controls";
import { NotFound } from "../components/not-found";
import { useCopyLink } from "../ui/use-copy-link";
import { useDocumentTitle } from "../ui/use-document-title";

// D62: polling, not Realtime. TanStack pauses it while the tab is hidden.
const pollMs = 5000;

/** A karaoke room (D62): the host's screen plays the queue, every member adds songs to it. */
export const RoomPage = ({ roomId }: { roomId: string }) => {
  const { t } = useTranslation();
  const queueId = useId();
  const queryClient = useQueryClient();
  const profile = useProfile();
  const { status: copyStatus, copy: copyLink } = useCopyLink();
  // Joining is how a guest first reads the room, and twice changes nothing, so it can be a query.
  const room = useQuery({
    queryKey: ["rooms", roomId],
    queryFn: () => api.joinRoom(roomId),
    staleTime: Infinity,
  });
  const queueKey = ["rooms", roomId, "queue"];
  const queue = useQuery({
    queryKey: queueKey,
    queryFn: () => api.listQueue(roomId),
    enabled: room.isSuccess,
    refetchInterval: pollMs,
  });
  // A fresh read after every change: after a song ends, the next one is the latest queue's first.
  const refetchQueue = () => queryClient.invalidateQueries({ queryKey: queueKey });
  const add = useMutation({
    mutationFn: (song: Song) => api.addToQueue({ roomId, songId: song.id }),
    onSettled: refetchQueue,
  });
  const remove = useMutation({
    mutationFn: (queueItemId: string) => api.removeFromQueue(queueItemId),
    onSettled: refetchQueue,
  });
  // The song the room is on, for guests too (the host's player names the tab the same way).
  useDocumentTitle(queue.data?.[0]?.song.title);

  // A malformed id is invalid_input (Postgres can't read it as a uuid): no such room either way.
  if (
    room.error instanceof ApiError &&
    (room.error.code === "not_found" || room.error.code === "invalid_input")
  ) {
    return <NotFound title={t("rooms.notFound")} />;
  }
  if (room.isError) {
    return (
      <p role="alert" className="py-24 text-center text-lg text-danger">
        {t("rooms.openError")}
      </p>
    );
  }

  const isHost = room.data !== undefined && room.data.hostId === profile.data?.id;
  const current = queue.data?.[0];
  const playing = isHost && current !== undefined;

  return (
    <div className="space-y-10">
      {/* The key starts a new player for each song; it plays by itself (D58). */}
      {playing && (
        <PlayerPage
          key={current.id}
          songId={current.song.id}
          onEnded={() => remove.mutate(current.id)}
        />
      )}
      <section aria-labelledby={queueId} className="mx-auto max-w-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* The player's song title is the page's h1 while it plays. */}
          {playing ? (
            <h2 id={queueId} className="text-2xl font-bold tracking-tight">
              {t("rooms.title")}
            </h2>
          ) : (
            <h1 id={queueId} className="text-3xl font-bold tracking-tight">
              {t("rooms.title")}
            </h1>
          )}
          <div className="flex items-center gap-3">
            <output className="text-sm text-ink-muted">
              {copyStatus === "copied" && t("player.linkCopied")}
              {copyStatus === "copyFailed" && t("player.copyFailed")}
            </output>
            <button type="button" onClick={() => void copyLink()} className={secondaryButton}>
              {t("rooms.copyLink")}
            </button>
          </div>
        </div>
        <p className="text-ink-muted">{isHost ? t("rooms.hostHint") : t("rooms.guestHint")}</p>
        <div>
          <h2 className="mb-3 text-lg font-semibold">{t("rooms.add")}</h2>
          <SearchBox onChoose={(song) => add.mutate(song)} />
          <output className="block text-sm text-success empty:hidden">
            {add.isSuccess && t("rooms.added", { title: add.variables.title })}
          </output>
          {add.isError && (
            <p role="alert" className="text-sm text-danger">
              {t("rooms.addError")}
            </p>
          )}
        </div>
        <div>
          <h2 className="mb-3 text-lg font-semibold">{t("rooms.queue")}</h2>
          {remove.isError && (
            <p role="alert" className="mb-3 text-sm text-danger">
              {t("rooms.removeError")}
            </p>
          )}
          {queue.isError ? (
            <p role="alert" className="text-danger">
              {t("rooms.loadError")}
            </p>
          ) : !queue.data ? (
            <output>{t("rooms.loading")}</output>
          ) : queue.data.length === 0 ? (
            <p className="text-ink-muted">{t("rooms.empty")}</p>
          ) : (
            <ol aria-label={t("rooms.queue")} className="divide-y divide-line">
              {queue.data.map((item, index) => (
                <li key={item.id} className="flex items-center gap-3 py-3">
                  <Thumbnail
                    thumbnail={item.song.thumbnail}
                    sizes="7rem"
                    className="w-28 rounded-xl"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{item.song.title}</span>
                    <span className="block truncate text-sm text-ink-muted">
                      {index === 0 ? t("rooms.singing") : item.song.artist}
                    </span>
                  </span>
                  {/* The UI's check only: RLS lets only the host remove (D62). */}
                  {isHost && (
                    <button
                      type="button"
                      aria-label={
                        index === 0 ? undefined : t("rooms.remove", { title: item.song.title })
                      }
                      disabled={remove.isPending}
                      onClick={() => remove.mutate(item.id)}
                      className={secondaryButton}
                    >
                      {index === 0 ? t("rooms.skip") : "✕"}
                    </button>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>
    </div>
  );
};
