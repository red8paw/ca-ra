import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { Alert } from "../components/alert";
import { bigPrimaryButton } from "../components/controls";
import { LogoMark } from "../components/logo-mark";
import { Circle } from "../components/memphis-shapes";

/**
 * D68: rooms promoted on the home page, beside the search (under it on smaller screens). Starts a new room with this
 * user as its host (D62). The home page is signed in only, so no profile check here.
 */
export const StartRoomCard = () => {
  const { t } = useTranslation();
  const titleId = useId();
  const navigate = useNavigate();
  const start = useMutation({
    mutationFn: () => api.createRoom(),
    onSuccess: (room) => navigate({ to: "/rooms/$roomId", params: { roomId: room.id } }),
  });
  return (
    <section aria-labelledby={titleId} className="relative lg:rotate-2">
      <Circle className="absolute -bottom-4 -left-4 hidden size-14 bg-teal lg:block" />
      <div className="relative grid gap-4 border-2 border-ink bg-yellow p-5 text-on-pop shadow-hard-lg sm:grid-cols-[1fr_auto] sm:items-center sm:gap-6 sm:p-7 lg:grid-cols-1">
        {/* pr: room for the chicken in the corner. */}
        <div className="pr-14">
          <h2
            id={titleId}
            className="text-3xl leading-none font-black text-balance uppercase sm:text-4xl"
          >
            {t("rooms.promo.title")}
          </h2>
          <p className="mt-3 text-base font-medium text-pretty sm:text-lg">
            {t("rooms.promo.text")}
          </p>
        </div>
        <button
          type="button"
          disabled={start.isPending}
          onClick={() => start.mutate()}
          className={`${bigPrimaryButton} justify-self-start`}
        >
          {t("rooms.start")} <span aria-hidden>→</span>
        </button>
        {start.isError ? (
          <div className="sm:col-span-full">
            <Alert title={t("rooms.startError.title")}>{t("rooms.startError.hint")}</Alert>
          </div>
        ) : null}
      </div>
      <LogoMark className="absolute -top-9 right-0 size-20 -rotate-12 text-pink sm:-right-4" />
    </section>
  );
};
