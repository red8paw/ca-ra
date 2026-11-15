import { ApiError, type OpenRequest } from "@ca-ra/supabase-api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { Thumbnail } from "../songs/thumbnail";
import { requestsQuery } from "./requests-query";
import { parseSongInfo } from "./song-info";
import { SongInfoForm } from "./song-info-form";
import { secondaryButton } from "../ui/controls";

const approveErrorKey = (error: Error) => {
  if (!(error instanceof ApiError)) return "admin.requests.approveError";
  if (error.code === "invalid_input") return "admin.songInfo.invalid";
  if (error.code === "conflict") return "admin.requests.conflict";
  return "admin.requests.approveError";
};

const RequestItem = ({ request }: { request: OpenRequest }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [approving, setApproving] = useState(false);
  const approve = useMutation({
    mutationFn: (form: FormData) =>
      api.approveRequest({ youtubeVideoId: request.youtubeVideoId, ...parseSongInfo(form) }),
    // ["admin"]: the request leaves this list and the song joins the songs list.
    onSuccess: async (song) => {
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      await navigate({ to: "/admin/songs/$songId", params: { songId: song.id } });
    },
  });

  return (
    <li className="py-3">
      {/* The song list's row grid: on phones the button goes under the text, beside the thumbnail. */}
      <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 sm:grid-cols-[7rem_minmax(0,1fr)_auto]">
        <Thumbnail
          thumbnail={request.thumbnail}
          sizes="112px"
          className="w-28 rounded-lg max-sm:row-span-2"
        />
        <div className="min-w-0">
          <a
            href={`https://www.youtube.com/watch?v=${request.youtubeVideoId}`}
            target="_blank"
            rel="noreferrer"
            className="font-semibold break-words hover:underline"
          >
            {t("admin.requests.video", { id: request.youtubeVideoId })}
          </a>
          <span className="block text-sm text-ink-muted">
            {t("admin.requests.count", { count: request.requestCount })} ·{" "}
            {t("admin.requests.lastRequested", { date: request.lastRequestedAt })}
          </span>
        </div>
        {/* Outline: the form's "Create song" is the primary action. Every row has this button: the label
            tells screen readers which video. */}
        <button
          type="button"
          aria-expanded={approving}
          aria-label={t(approving ? "admin.requests.cancelVideo" : "admin.requests.approveVideo", {
            id: request.youtubeVideoId,
          })}
          onClick={() => setApproving(!approving)}
          className={`${secondaryButton} justify-self-start max-sm:col-start-2`}
        >
          {t(approving ? "admin.requests.cancel" : "admin.requests.approve")}
        </button>
      </div>
      {approving && (
        <SongInfoForm
          submitLabel={t("admin.requests.create")}
          pending={approve.isPending}
          onSubmit={(form) => approve.mutate(form)}
        />
      )}
      {approve.isError && (
        <p role="alert" className="mt-2">
          {t(approveErrorKey(approve.error))}
        </p>
      )}
    </li>
  );
};

export const RequestList = () => {
  const { t } = useTranslation();
  const requests = useQuery(requestsQuery);

  if (requests.isPending) return <p className="text-ink-muted">{t("admin.requests.loading")}</p>;
  if (requests.isError) return <p role="alert">{t("admin.requests.loadError")}</p>;
  if (requests.data.length === 0) return <p>{t("admin.requests.empty")}</p>;

  return (
    // A row as wide as it needs: the action stays near its song on wide screens.
    <ul className="max-w-4xl divide-y divide-line border-y border-line">
      {requests.data.map((request) => (
        <RequestItem key={request.youtubeVideoId} request={request} />
      ))}
    </ul>
  );
};
