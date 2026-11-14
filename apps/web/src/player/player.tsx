import type { PlaybackSources } from "@ca-ra/supabase-api";
import type { SyncedLyrics } from "@ca-ra/lyrics-core/synced-lyrics";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FullscreenButton } from "./fullscreen-button";
import { LyricsCanvas } from "./lyrics-canvas";
import { PlaybackControls } from "./playback-controls";
import { ShortcutsButton } from "./shortcuts-button";
import { switchSource } from "./switch-source";
import { useMediaSession, type MediaInfo } from "./use-media-session";

const sounds = ["instrumental", "original", "vocals"] as const;
type Sound = (typeof sounds)[number];

export const Player = ({
  sources,
  lyrics,
  media,
}: {
  sources: PlaybackSources;
  lyrics: SyncedLyrics;
  /** The song for the lock screen and media keys; the admin review player has none. */
  media?: MediaInfo;
}) => {
  const { t } = useTranslation();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [sound, setSound] = useState<Sound>("instrumental");
  useMediaSession(audioRef, media);

  const urls: Record<Sound, string> = {
    instrumental: sources.instrumentalUrl,
    original: sources.originalUrl,
    vocals: sources.vocalsUrl,
  };

  const choose = (next: Sound) => {
    const audio = audioRef.current;
    if (!audio || next === sound) return;
    if (switchSource(audio, urls[next])) setSound(next);
  };

  return (
    <div className="space-y-4">
      <LyricsCanvas lyrics={lyrics} audioRef={audioRef} />
      {/* `src` is only the first source: switchSource changes it later, outside React (D42). */}
      {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- the lyrics are the captions: on the canvas, and as text inside it for screen readers */}
      <audio ref={audioRef} src={sources.instrumentalUrl} preload="auto" />
      <PlaybackControls audioRef={audioRef} lines={lyrics.lines} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <fieldset className="inline-flex rounded-full bg-ink/10 p-1">
          <legend className="sr-only">{t("player.sound")}</legend>
          {sounds.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={s === sound}
              onClick={() => choose(s)}
              className="rounded-full px-3 py-1.5 text-sm sm:px-4 text-ink/70 transition-colors hover:text-ink aria-pressed:bg-ink aria-pressed:text-bg"
            >
              {t(`player.sounds.${s}`)}
            </button>
          ))}
        </fieldset>
        <div className="flex items-center gap-1">
          <ShortcutsButton />
          <FullscreenButton />
        </div>
      </div>
    </div>
  );
};
