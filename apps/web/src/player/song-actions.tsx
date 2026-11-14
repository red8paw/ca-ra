import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { favoritesQuery } from "../songs/favorites-query";
import { blurAfterMouseClick, iconButton } from "../ui/controls";

const favoritesKey = favoritesQuery.queryKey;

const buttonClass = `${iconButton} aria-pressed:text-accent`;

/** Favourite and copy link, next to the song's title. */
export const SongActions = ({ songId }: { songId: string }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const favorites = useQuery(favoritesQuery);
  const favorite = favorites.data?.includes(songId) ?? false;
  // D53: the star changes at once and rolls back if the save fails.
  const toggle = (ids: string[] = [], on: boolean) =>
    on ? [...ids.filter((id) => id !== songId), songId] : ids.filter((id) => id !== songId);
  const setFavorite = useMutation({
    // One save at a time, in click order: a quick star then unstar reaches the server in that order.
    mutationKey: favoritesKey,
    scope: { id: "favorites" },
    mutationFn: (next: boolean) => api.setFavorite({ songId, favorite: next }),
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey: favoritesKey });
      queryClient.setQueryData<string[]>(favoritesKey, (ids) => toggle(ids, next));
    },
    // Undo this change only (not a snapshot), so it works even before the list had loaded.
    onError: (_error, next) =>
      queryClient.setQueryData<string[]>(favoritesKey, (ids) => toggle(ids, !next)),
    // Refetch after the last save only: an earlier answer would flip the star back for a moment.
    onSettled: () =>
      queryClient.isMutating({ mutationKey: favoritesKey }) === 1
        ? queryClient.invalidateQueries({ queryKey: favoritesKey })
        : undefined,
  });
  const [copyStatus, setCopyStatus] = useState<"copied" | "copyFailed" | null>(null);

  const copyLink = async () => {
    // `navigator.clipboard` is missing on a non-secure page (http on a phone), and writing can be refused.
    const copied = await navigator.clipboard?.writeText(window.location.href).then(
      () => true,
      () => false,
    );
    setCopyStatus(copied ? "copied" : "copyFailed");
    setTimeout(() => setCopyStatus(null), 2000);
  };

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-label={t("player.favorite")}
        aria-pressed={favorite}
        onClick={(event) => {
          blurAfterMouseClick(event);
          setFavorite.mutate(!favorite);
        }}
        className={buttonClass}
      >
        <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
          <path
            d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"
            fill={favorite ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <button
        type="button"
        aria-label={t("player.copyLink")}
        onClick={(event) => {
          blurAfterMouseClick(event);
          void copyLink();
        }}
        className={buttonClass}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          aria-hidden
        >
          <path d="M10 14a4.5 4.5 0 006.4 0l3-3a4.5 4.5 0 00-6.4-6.4l-1 1" />
          <path d="M14 10a4.5 4.5 0 00-6.4 0l-3 3a4.5 4.5 0 006.4 6.4l1-1" />
        </svg>
      </button>
      <output className="text-sm text-ink/80">
        {copyStatus === "copied" && t("player.linkCopied")}
        {copyStatus === "copyFailed" && t("player.copyFailed")}
        {setFavorite.isError && t("player.favoriteError")}
      </output>
    </div>
  );
};
