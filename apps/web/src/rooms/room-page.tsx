import { ApiError, type QueueItem, type Song } from "@ca-ra/backend-api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useId, useRef } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { useProfile } from "../auth/use-profile";
import { PlayerPage } from "../player/player-page";
import { SearchBox } from "../search/search-box";
import { Cover } from "../songs/cover";
import { iconButton } from "../components/controls";
import { SectionHeading } from "../components/section-heading";
import { NotFound } from "../components/not-found";
import { CopyLinkButton } from "../ui/copy-link-button";
import { useDocumentTitle } from "../ui/use-document-title";

// D62: polling, not Realtime. TanStack pauses it while the tab is hidden.
const pollMs = 5000;

/** A karaoke room (D62): the host's screen plays the queue, every member adds songs to it. */
export const RoomPage = ({ roomId }: { roomId: string }) => {
  const { t } = useTranslation();
  const titleId = useId();
  const singingId = useId();
  const queryClient = useQueryClient();
  const profile = useProfile();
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
  const hideAdded = useRef<ReturnType<typeof setTimeout>>(undefined);
  const add = useMutation({
    mutationFn: (song: Song) => api.addToQueue({ roomId, songId: song.id }),
    // A new add cancels the last one's timer, so it can't clear this add's message.
    onMutate: () => clearTimeout(hideAdded.current),
    // The new song shows in the queue; the message only confirms it for a moment.
    onSuccess: () => {
      hideAdded.current = setTimeout(() => add.reset(), 3000);
    },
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

  const upNext = queue.data?.slice(1) ?? [];
  const removeButton = (itemId: string, label: string) =>
    // The UI's check only: RLS lets only the host remove (D62).
    isHost && (
      <button
        type="button"
        aria-label={label}
        disabled={remove.isPending}
        onClick={() => remove.mutate(itemId)}
        className={iconButton}
      >
        ✕
      </button>
    );
  // One look for the song singing now and the songs coming up.
  const songRow = (item: QueueItem, label: string) => (
    <>
      <Cover src={item.song.coverUrl} className="w-16" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold">{item.song.title}</span>
        <span className="block truncate text-sm text-ink-muted">{item.song.artist}</span>
      </span>
      {removeButton(item.id, label)}
    </>
  );

  const panel = (
    // Next to the player, a long queue scrolls on its own (the search's list must not be cut off).
    <section aria-labelledby={titleId} className="space-y-8 lg:flex lg:max-h-full lg:flex-col">
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-3">
          <h1 id={titleId} className="text-3xl font-black tracking-tight uppercase">
            {t("rooms.title")}
          </h1>
          <CopyLinkButton label={t("rooms.share")} />
        </div>
        {/* Empty until the room says who hosts it: the host never sees the guest's hint first. min-h-lh: no shift. */}
        <p className="min-h-lh text-ink-muted">
          {room.data && (isHost ? t("rooms.hostHint") : t("rooms.guestHint"))}
        </p>
      </div>
      {current && (
        <section aria-labelledby={singingId} className="space-y-3">
          <SectionHeading id={singingId} marker="yellow">
            {t("rooms.singing")}
          </SectionHeading>
          <div className="flex items-center gap-4">{songRow(current, t("rooms.skip"))}</div>
        </section>
      )}
      <div className="space-y-3 lg:flex lg:min-h-0 lg:flex-col">
        <SectionHeading marker="teal">
          {t("rooms.upNext")}
          {upNext.length > 0 && ` (${upNext.length})`}
        </SectionHeading>
        <SearchBox onChoose={(song) => add.mutate(song)} />
        <output className="block text-sm text-success empty:hidden">
          {add.isSuccess && t("rooms.added", { title: add.variables.title })}
        </output>
        {add.isError && (
          <p role="alert" className="text-sm text-danger">
            {add.error instanceof ApiError && add.error.code === "conflict"
              ? t("rooms.alreadyQueued", { title: add.variables.title })
              : t("rooms.addError")}
          </p>
        )}
        {remove.isError && (
          <p role="alert" className="text-sm text-danger">
            {t("rooms.removeError")}
          </p>
        )}
        {queue.isError ? (
          <p role="alert" className="text-danger">
            {t("rooms.loadError")}
          </p>
        ) : !queue.data ? (
          <output>{t("rooms.loading")}</output>
        ) : current === undefined ? (
          <p className="text-ink-muted">{t("rooms.empty")}</p>
        ) : (
          <ol
            // No scrollbar: it takes width in some browsers (Firefox) and breaks the rows. The list still scrolls.
            aria-label={t("rooms.upNext")}
            className="divide-y divide-line lg:min-h-0 lg:-mr-1 lg:overflow-y-auto lg:overscroll-contain lg:pr-1 lg:[scrollbar-width:none] lg:[&::-webkit-scrollbar]:hidden"
          >
            {upNext.map((item) => (
              <li key={item.id} className="flex items-center gap-4 py-3">
                {songRow(item, t("rooms.remove", { title: item.song.title }))}
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );

  // One tree for both layouts: the search box stays (with its text and focus) when the first song starts.
  return (
    <div
      className={
        playing
          ? // D62: on a laptop the host sees the lyrics and the room at once; under lg the room goes below.
            // The lyrics take the height the header, the gap above and the controls leave (18rem).
            "grid gap-10 [--lyrics-height:50svh] lg:mt-12 lg:grid-cols-[minmax(0,1fr)_22.5rem] lg:gap-12 lg:[--lyrics-height:calc(100svh-18rem)]"
          : // A guest, or a host with an empty queue: the panel alone, in one column.
            "mx-auto max-w-2xl"
      }
    >
      {/* A new song plays by itself (D58). No key: full screen stays from song to song (D75). */}
      {playing && (
        <PlayerPage
          songId={current.song.id}
          withHeader={false}
          onEnded={() => remove.mutate(current.id)}
        />
      )}
      {/* Like the song page's cover: the player sets the row's height, the panel sits in its middle. */}
      <div className={playing ? "lg:relative" : undefined}>
        <div
          className={
            playing ? "lg:absolute lg:inset-0 lg:flex lg:flex-col lg:justify-center" : undefined
          }
        >
          {panel}
        </div>
      </div>
    </div>
  );
};
