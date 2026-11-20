import type { SyncedLyrics } from "@ca-ra/lyrics-core/synced-lyrics";
import type { PlaybackSources } from "@ca-ra/supabase-api";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { blurAfterMouseClick, segment, segmentGroup } from "../components/controls";
import { FullscreenButton } from "./controls/fullscreen-button";
import { KaraokeSettingsButton } from "./settings/karaoke-settings-button";
import { KeyControls } from "./audio/key-controls";
import { LyricsCanvas } from "./lyrics/lyrics-canvas";
import { PlaybackControls } from "./controls/playback-controls";
import { ShortcutsButton } from "./controls/shortcuts-button";
import { switchSource } from "./audio/switch-source";
import { useMediaSession, type MediaInfo } from "./controls/use-media-session";

const sounds = ["instrumental", "original"] as const;
type Sound = (typeof sounds)[number];

export const Player = ({
  sources,
  lyrics,
  media,
  onEnded,
  review = false,
}: {
  sources: PlaybackSources;
  lyrics: SyncedLyrics;
  /** The song for the lock screen and media keys; the admin review player has none. */
  media?: MediaInfo;
  /** A room plays its next song (D62). */
  onEnded?: () => void;
  /** D77: the admin review player doesn't start by itself and has only the sound switch and the timeline. */
  review?: boolean;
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
    if (!review) audioRef.current?.play().catch(() => {});
  }, [review]);

  const urls: Record<Sound, string> = {
    instrumental: sources.instrumentalUrl,
    original: sources.originalUrl,
  };

  const choose = (next: Sound) => {
    const audio = audioRef.current;
    if (!audio || next === sound) return;
    if (switchSource(audio, urls[next])) setSound(next);
  };

  return (
    // D75: in full screen the lyrics take the height the cover and the time leave.
    <div className="space-y-4 fullscreen:flex fullscreen:min-h-0 fullscreen:flex-1 fullscreen:flex-col">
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
      {/* D75: full screen is for singing: no sound, key or settings; Escape leaves it. */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3 fullscreen:hidden">
        <fieldset className={segmentGroup}>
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
              className={segment}
            >
              {t(`player.sounds.${s}`)}
            </button>
          ))}
        </fieldset>
        {!review && (
          <>
            <KeyControls audioRef={audioRef} delayRef={delayRef} />
            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <KaraokeSettingsButton />
              <ShortcutsButton />
              <FullscreenButton />
            </div>
          </>
        )}
      </div>
    </div>
  );
};
