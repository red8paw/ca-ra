import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { useProfile } from "../auth/use-profile";

/** In the header for a signed-in user: a new room, with this user as its host (D62). */
export const StartRoomButton = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const profile = useProfile();
  const start = useMutation({
    mutationFn: () => api.createRoom(),
    onSuccess: (room) => navigate({ to: "/rooms/$roomId", params: { roomId: room.id } }),
  });
  if (!profile.data) return null;
  return (
    <>
      <button
        type="button"
        disabled={start.isPending}
        onClick={() => start.mutate()}
        className="rounded-full px-3 py-1.5 text-ink-muted transition-colors hover:bg-ink/10 hover:text-ink disabled:opacity-60"
      >
        {t("rooms.start")}
      </button>
      {start.isError && (
        <p role="alert" className="text-sm text-danger">
          {t("rooms.startError")}
        </p>
      )}
    </>
  );
};
