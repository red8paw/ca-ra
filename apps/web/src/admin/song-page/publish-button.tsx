import type { AdminSong } from "@ca-ra/supabase-api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "../../api/api";
import { primaryButton } from "../../components/controls";

/** Publish from review; unpublish a published song (to edit its lyrics). Other stages: nothing. */
export const PublishButton = ({ song }: { song: AdminSong }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const published = song.stage === "published";
  const change = useMutation({
    mutationFn: () => (published ? api.unpublishSong(song.id) : api.publishSong(song.id)),
    // INTERVIEW: invalidateQueries ignores staleTime: the admin's tab updates at once. Other users' tabs: reload, or the next focus / Home visit after 5 min (demo gotcha).
    // Users' song list changes too.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin"] }),
        queryClient.invalidateQueries({ queryKey: ["songs"] }),
      ]),
  });

  if (song.stage !== "review" && !published) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => change.mutate()}
        disabled={change.isPending}
        className={primaryButton}
      >
        {t(published ? "admin.publish.unpublish" : "admin.publish.publish")}
      </button>
      {change.isError && (
        <p role="alert" className="text-danger">
          {t("admin.publish.error")}
        </p>
      )}
    </>
  );
};
