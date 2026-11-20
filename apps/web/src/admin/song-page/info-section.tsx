import { ApiError, type AdminSong } from "@ca-ra/supabase-api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "../../api/api";
import { SectionHeading } from "../../components/section-heading";
import { parseSongInfo } from "../song-info/song-info";
import { SongInfoForm } from "../song-info/song-info-form";

export const InfoSection = ({ song }: { song: AdminSong }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const update = useMutation({
    mutationFn: (form: FormData) => api.updateSongInfo({ songId: song.id, ...parseSongInfo(form) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin"] }),
  });
  const invalid = update.error instanceof ApiError && update.error.code === "invalid_input";

  return (
    <section>
      <SectionHeading marker="pink">{t("admin.song.info")}</SectionHeading>
      <SongInfoForm
        defaultValues={song}
        submitLabel={t("admin.song.save")}
        pending={update.isPending}
        onSubmit={(form) => update.mutate(form)}
      />
      {/* <output> is a live region: always in the page, so screen readers announce the message. */}
      <output className="block text-success empty:hidden">
        {update.isSuccess && t("admin.song.saved")}
      </output>
      {update.isError && (
        <p role="alert" className="text-danger">
          {t(invalid ? "admin.songInfo.invalid" : "admin.song.saveError")}
        </p>
      )}
    </section>
  );
};
