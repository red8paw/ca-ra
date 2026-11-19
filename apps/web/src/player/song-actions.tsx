import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { favoritesQuery } from "../songs/favorites-query";
import { blurAfterMouseClick, iconButton, statusColors } from "../components/controls";
import { CopyLinkButton } from "../ui/copy-link-button";

const favoritesKey = favoritesQuery.queryKey;

// Red on the button itself for a moment when the save fails: nothing moves.
const buttonClass = `${iconButton} ${statusColors} aria-pressed:bg-pink aria-pressed:text-on-pop`;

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

  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <button
        type="button"
        aria-label={t("player.favorite")}
        aria-pressed={favorite}
        // Red until the next click; the star is back as it was.
        data-status={setFavorite.isError ? "failed" : undefined}
        onClick={(event) => {
          blurAfterMouseClick(event);
          setFavorite.mutate(!favorite);
        }}
        className={buttonClass}
      >
        <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
          <path
            d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"
            fill={favorite ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <CopyLinkButton />
      {/* For screen readers; the button shows it on screen. */}
      <output className="sr-only">{setFavorite.isError && t("player.favoriteError")}</output>
    </div>
  );
};
