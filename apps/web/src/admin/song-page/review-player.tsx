import { useTranslation } from "react-i18next";
import { Player } from "../../player/player";
import { usePlayback } from "../../player/use-playback";

/** The admin listens before publishing. RLS lets admins sign URLs for songs in review (D36). */
export const ReviewPlayer = ({ songId }: { songId: string }) => {
  const { t } = useTranslation();
  const { sources, lyrics } = usePlayback(songId);

  if (sources.isError || lyrics.isError)
    return (
      <p role="alert" className="text-danger">
        {t("admin.song.playerError")}
      </p>
    );
  if (!sources.data || !lyrics.data) return <p className="text-ink-muted">{t("player.loading")}</p>;
  return (
    // D77: full width, so a shorter canvas than the song page's keeps the lyrics small and the timings in view.
    <div className="border-2 border-ink bg-bg p-4 text-ink shadow-hard [--lyrics-height:18rem]">
      <Player sources={sources.data} lyrics={lyrics.data} review />
    </div>
  );
};
