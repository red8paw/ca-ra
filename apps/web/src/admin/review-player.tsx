import { useTranslation } from "react-i18next";
import { Player } from "../player/player";
import { usePlayback } from "../player/use-playback";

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
  // D54: the player is dark in every theme (its lyrics glow with plus-lighter).
  return (
    <div className="rounded-2xl border border-line bg-bg p-4 text-ink scheme-dark">
      <Player sources={sources.data} lyrics={lyrics.data} />
    </div>
  );
};
