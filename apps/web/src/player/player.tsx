import type { SyncedLyrics } from "@ca-ra/lyrics-core/synced-lyrics";
import type { PlaybackSources } from "@ca-ra/supabase-api";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { blurAfterMouseClick, chip } from "../components/controls";
import { FullscreenButton } from "./fullscreen-button";
import { KaraokeSettingsButton } from "./karaoke-settings-button";
import { KeyControls } from "./key-controls";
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
  onEnded,
}: {
  sources: PlaybackSources;
  lyrics: SyncedLyrics;
  /** The song for the lock screen and media keys; the admin review player has none. */
  media?: MediaInfo;
  /** A room plays its next song (D62). */
  onEnded?: () => void;
}) => {
  const { t } = useTranslation();
  const audioRef = useRef<HTMLAudioElement>(null);
  // D57: how late the pitch-shifted sound is, so the lyrics wait for it.
  const delayRef = useRef(0);
  const [sound, setSound] = useState<Sound>("instrumental");
  useMediaSession(audioRef, media);
  // Starts once the audio and lyrics are here. Without a recent tap on the page (a direct link; iOS Safari, which
  // allows play() only inside the tap), the browser refuses it and Play stays.
  useEffect(() => {
    audioRef.current?.play().catch(() => {});
  }, []);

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
      <LyricsCanvas lyrics={lyrics} audioRef={audioRef} delayRef={delayRef} />
      {/* `src` is only the first source: switchSource changes it later, outside React (D42).
          crossOrigin: Web Audio gets silence from another origin's file without CORS (D57). */}
      {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- the lyrics are the captions: on the canvas, and as text inside it for screen readers */}
      <audio
        ref={audioRef}
        src={sources.instrumentalUrl}
        preload="auto"
        crossOrigin="anonymous"
        onEnded={onEnded}
      />
      <PlaybackControls audioRef={audioRef} lines={lyrics.lines} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <fieldset className="inline-flex rounded-full bg-ink/10 p-1">
          <legend className="sr-only">{t("player.sound")}</legend>
          {sounds.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={s === sound}
              onClick={(event) => {
                blurAfterMouseClick(event);
                choose(s);
              }}
              className={chip}
            >
              {t(`player.sounds.${s}`)}
            </button>
          ))}
        </fieldset>
        <KeyControls audioRef={audioRef} delayRef={delayRef} />
        <div className="flex items-center gap-1">
          <KaraokeSettingsButton />
          <ShortcutsButton />
          <FullscreenButton />
        </div>
      </div>
    </div>
  );
};
