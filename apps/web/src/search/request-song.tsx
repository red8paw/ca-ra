import { ApiError } from "@ca-ra/supabase-api";
import { useMutation } from "@tanstack/react-query";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { field, secondaryButton } from "../components/controls";
import { RequiredMark } from "../components/required-mark";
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
    <section
      aria-labelledby={`${id}-title`}
      className="mt-4 border-2 border-ink bg-surface p-5 shadow-hard"
    >
      <h2 id={`${id}-title`} className="text-lg font-black uppercase">
        {t("request.title")}
      </h2>
      <p className="mt-1 text-sm text-ink-muted">{t("request.hint")}</p>
      <form
        className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const input = new FormData(e.currentTarget).get("link");
          if (typeof input === "string") request.mutate(input);
        }}
      >
        <label htmlFor={id} className="grid flex-1 gap-1.5 text-sm font-medium text-ink-muted">
          <span>
            {t("request.link")}
            <RequiredMark />
          </span>
          <input
            id={id}
            name="link"
            required
            autoComplete="off"
            inputMode="url"
            // A typed video id is case-sensitive: no capital first letter, no corrections.
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="https://youtu.be/…"
            className={field}
          />
        </label>
        <button
          type="submit"
          disabled={request.isPending}
          // Secondary: the page's one primary is Start a room (D68).
          className={`${secondaryButton} h-11`}
        >
          {t("request.submit")}
        </button>
      </form>
      {request.isError && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {t(errorKey(request.error))}
        </p>
      )}
      {/* <output> is a live region: always in the page, so screen readers announce the message.
          The form stays, so focus stays on its button. */}
      <output className="mt-3 block text-sm text-success empty:hidden">
        {request.isSuccess && t("request.sent")}
      </output>
    </section>
  );
};
