import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { Alert } from "../components/alert";
import { primaryButton } from "../components/controls";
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
      <Circle className="absolute -bottom-3 -left-3 hidden size-10 bg-teal lg:block" />
      <div className="relative grid gap-3 border-2 border-ink bg-yellow p-4 text-on-pop sm:gap-4 sm:p-5 shadow-hard sm:grid-cols-[1fr_auto] sm:items-center lg:grid-cols-1">
        {/* pr: room for the chicken in the corner. */}
        <div className="pr-10">
          <h2 id={titleId} className="text-xl leading-tight font-black uppercase">
            {t("rooms.promo.title")}
          </h2>
          <p className="mt-1 text-sm font-medium text-pretty">{t("rooms.promo.text")}</p>
        </div>
        <button
          type="button"
          disabled={start.isPending}
          onClick={() => start.mutate()}
          className={`${primaryButton} justify-self-start`}
        >
          {t("rooms.start")} <span aria-hidden>→</span>
        </button>
        {start.isError ? (
          <div className="sm:col-span-full">
            <Alert title={t("rooms.startError.title")}>{t("rooms.startError.hint")}</Alert>
          </div>
        ) : null}
      </div>
      <LogoMark className="absolute -top-7 right-0 size-14 -rotate-12 text-pink sm:-right-3" />
    </section>
  );
};
