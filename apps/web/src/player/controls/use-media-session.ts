import { useEffect, type RefObject } from "react";
import { seekStepSeconds } from "./playback-controls";
import { seek } from "../audio/switch-source";

export type MediaInfo = { title: string; artist: string; artworkUrl: string };

/**
 * The song on the lock screen, in the OS media controls and on media keys (Media Session API): title, artist,
 * cover, ±5 s (or the OS's step) and seeking. Browsers without it are skipped.
 */
export const useMediaSession = (
  audioRef: RefObject<HTMLAudioElement | null>,
  info: MediaInfo | undefined,
) => {
  const { title, artist, artworkUrl } = info ?? {};

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || title === undefined || !("mediaSession" in navigator)) return;
    const session = navigator.mediaSession;
    session.metadata = new MediaMetadata({
      title,
      artist,
      artwork: [{ src: artworkUrl ?? "", sizes: "320x180", type: "image/jpeg" }],
    });

    // Play and pause: the browser already handles them on the playing <audio>.
    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      [
        "seekbackward",
        ({ seekOffset }) => seek(audio, audio.currentTime - (seekOffset ?? seekStepSeconds)),
      ],
      [
        "seekforward",
        ({ seekOffset }) => seek(audio, audio.currentTime + (seekOffset ?? seekStepSeconds)),
      ],
      ["seekto", ({ seekTime }) => seekTime !== undefined && seek(audio, seekTime)],
    ];
    for (const [action, handler] of handlers) session.setActionHandler(action, handler);
    return () => {
      session.metadata = null;
      for (const [action] of handlers) session.setActionHandler(action, null);
    };
  }, [audioRef, title, artist, artworkUrl]);
};
