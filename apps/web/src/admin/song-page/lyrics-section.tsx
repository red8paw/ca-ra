import { ApiError, type AdminSong } from "@ca-ra/supabase-api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../../api/api";
import { refetchWhileActive } from "../songs/refetch";
import { primaryButton, textArea } from "../../components/controls";
import { SectionHeading } from "../../components/section-heading";

const saveErrorKey = (error: Error) => {
  if (!(error instanceof ApiError)) return "admin.lyrics.saveError";
  if (error.code === "invalid_input") return "admin.lyrics.empty";
  // Saving lyrics queues alignment, and a song has one active job at a time.
  if (error.code === "conflict") return "admin.song.jobActive";
  return "admin.lyrics.saveError";
};

export const LyricsSection = ({ song }: { song: AdminSong }) => {
  const { t } = useTranslation();
  const headingId = useId();
  const queryClient = useQueryClient();
  const lyrics = useQuery({
    queryKey: ["admin", "lyrics", song.id],
    queryFn: () => api.getSongLyrics(song.id),
    // The lyrics job may find them; the textarea is uncontrolled, so what the admin typed stays.
    refetchInterval: refetchWhileActive([song.currentJob?.status]),
  });
  const save = useMutation({
    mutationFn: (text: string) => api.saveLyrics({ songId: song.id, lyrics: text }),
    // New lyrics mean a new synced lyrics file: the review player must not keep the old URL.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin"] }),
        queryClient.invalidateQueries({ queryKey: ["playback-sources", song.id] }),
      ]),
    // A conflict means a job the page doesn't show yet.
    onError: () => queryClient.invalidateQueries({ queryKey: ["admin"] }),
  });
  // D35: new lyrics clear the synced lyrics, so a published song must be unpublished first.
  const locked = song.stage === "published";

  return (
    <section>
      <SectionHeading id={headingId} marker="yellow">
        {t("admin.lyrics.title")}
      </SectionHeading>
      {lyrics.isPending && <p className="text-ink-muted">{t("admin.song.loading")}</p>}
      {lyrics.isError && (
        <p role="alert" className="text-danger">
          {t("admin.lyrics.loadError")}
        </p>
      )}
      {lyrics.isSuccess && (
        // Uncontrolled: a failed save or a refetch keeps what the admin typed.
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const text = new FormData(e.currentTarget).get("lyrics");
            if (typeof text === "string") save.mutate(text);
          }}
        >
          <textarea
            name="lyrics"
            aria-labelledby={headingId}
            defaultValue={lyrics.data ?? ""}
            disabled={locked}
            required
            rows={12}
            className={textArea}
          />
          {locked ? (
            <p className="text-ink-muted">{t("admin.lyrics.locked")}</p>
          ) : (
            <button
              type="submit"
              disabled={save.isPending}
              className={`justify-self-start ${primaryButton}`}
            >
              {t("admin.lyrics.save")}
            </button>
          )}
        </form>
      )}
      {/* <output> is a live region: always in the page, so screen readers announce the message. */}
      <output className="block text-success empty:hidden">
        {save.isSuccess && t("admin.lyrics.saved")}
      </output>
      {save.isError && (
        <p role="alert" className="text-danger">
          {t(saveErrorKey(save.error))}
        </p>
      )}
    </section>
  );
};
