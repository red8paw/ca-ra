import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { useProfile } from "../auth/use-profile";
import { Alert } from "../components/alert";
import { headerButton } from "../components/controls";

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
    // relative: the error hangs under the button, so the header stays one row.
    <div className="relative">
      <button
        type="button"
        disabled={start.isPending}
        onClick={() => start.mutate()}
        // A phone shows only the icon (the header is one row); the name stays for screen readers.
        className={`${headerButton} max-sm:w-10 max-sm:px-0`}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-5 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <circle cx="9" cy="8" r="3.5" />
          <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M18 8v6M15 11h6" />
        </svg>
        <span className="max-sm:sr-only">{t("rooms.start")}</span>
      </button>
      {start.isError ? (
        <div className="absolute top-full right-0 z-20 mt-3 w-72 whitespace-normal">
          <Alert title={t("rooms.startError.title")}>{t("rooms.startError.hint")}</Alert>
        </div>
      ) : null}
    </div>
  );
};
