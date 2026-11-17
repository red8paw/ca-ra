import { ApiError } from "@ca-ra/supabase-api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { parseYouTubeVideoId } from "../search/youtube-video-id";
import { secondaryButton } from "../ui/controls";
import { guessSongInfo } from "./guess-song-info";
import { approveErrorKey, parseSongInfo } from "./song-info";
import { SongInfoForm } from "./song-info-form";
import { youtubeVideoQuery } from "./youtube-video";

const VideoForm = ({ videoId }: { videoId: string }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const video = useQuery(youtubeVideoQuery(videoId));
  const approve = useMutation({
    mutationFn: async (form: FormData) => {
      const info = parseSongInfo(form);
      // D64: approval needs a request, so the admin requests the video first. Already requested: fine.
      await api.requestSong(videoId).catch((error: unknown) => {
        if (!(error instanceof ApiError && error.code === "conflict")) throw error;
      });
      return api.approveRequest({ youtubeVideoId: videoId, ...info });
    },
    onSuccess: async (song) => {
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      await navigate({ to: "/admin/songs/$songId", params: { songId: song.id } });
    },
  });

  if (video.isPending) return null;
  return (
    <div className="mt-6">
      <p className="font-semibold break-words">
        {video.data?.title ?? t("admin.requests.video", { id: videoId })}
      </p>
      <p className="text-sm text-ink-muted">
        {video.data === null ? t("admin.requests.unavailable") : video.data?.channel}
      </p>
      {/* The form's fields are filled only when it first renders: after YouTube answers (or fails). */}
      <SongInfoForm
        defaultValues={video.data ? guessSongInfo(video.data) : undefined}
        submitLabel={t("admin.requests.approve")}
        pending={approve.isPending}
        onSubmit={(form) => approve.mutate(form)}
      />
      {approve.isError && (
        <p role="alert" className="mt-2">
          {t(approveErrorKey(approve.error))}
        </p>
      )}
    </div>
  );
};

/** D64: the admin adds a song from a YouTube link, without a user's request. */
export const AddSong = () => {
  const { t } = useTranslation();
  const [link, setLink] = useState("");
  const videoId = link ? parseYouTubeVideoId(link) : null;

  return (
    <section className="max-w-4xl">
      <form
        className="flex flex-col gap-2 sm:flex-row sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          const input = new FormData(e.currentTarget).get("link");
          if (typeof input === "string") setLink(input);
        }}
      >
        <label className="grid flex-1 gap-1 text-sm">
          {t("request.link")}
          <input
            name="link"
            required
            autoComplete="off"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="https://youtu.be/…"
            className="rounded border border-line bg-surface px-2 py-1 text-ink"
          />
        </label>
        <button type="submit" className={`${secondaryButton} justify-self-start`}>
          {t("admin.add.find")}
        </button>
      </form>
      {link && !videoId && (
        <p role="alert" className="mt-2">
          {t("request.invalid")}
        </p>
      )}
      {/* key: another video gets a fresh form, filled from its own guess. */}
      {videoId && <VideoForm key={videoId} videoId={videoId} />}
    </section>
  );
};
