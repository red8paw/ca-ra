import { ApiError } from "@ca-ra/supabase-api";
import { useMutation } from "@tanstack/react-query";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { parseYouTubeVideoId } from "./youtube-video-id";

const errorKey = (error: Error) => {
  if (!(error instanceof ApiError)) return "request.error";
  if (error.code === "invalid_input") return "request.invalid";
  // unique (requested_by, youtube_video_id): a normal action, not a failure.
  if (error.code === "conflict") return "request.duplicate";
  return "request.error";
};

/** D31: a request is a YouTube link. The admin approves it and types the title. */
export const RequestSong = () => {
  const { t } = useTranslation();
  const id = useId();
  const request = useMutation({
    mutationFn: (input: string) => {
      const videoId = parseYouTubeVideoId(input);
      if (!videoId) throw new ApiError("invalid_input");
      return api.requestSong(videoId);
    },
  });

  return (
    <>
      <form
        className="mt-2 flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const input = new FormData(e.currentTarget).get("link");
          if (typeof input === "string") request.mutate(input);
        }}
      >
        <label htmlFor={id} className="grid gap-1 text-sm">
          {t("request.link")}
          <input
            id={id}
            name="link"
            required
            autoComplete="off"
            placeholder="https://youtu.be/…"
            className="rounded border border-line bg-surface px-2 py-1 text-ink"
          />
        </label>
        <button
          type="submit"
          disabled={request.isPending}
          className="rounded-lg bg-accent px-4 py-1.5 font-medium text-bg disabled:opacity-60"
        >
          {t("request.submit")}
        </button>
        {request.isError && (
          <p role="alert" className="basis-full">
            {t(errorKey(request.error))}
          </p>
        )}
      </form>
      {/* <output> is a live region: always in the page, so screen readers announce the message.
          The form stays, so focus stays on its button. */}
      <output className="mt-2 block empty:hidden">{request.isSuccess && t("request.sent")}</output>
    </>
  );
};
