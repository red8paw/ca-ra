import { useEffect, type RefObject } from "react";

export type MediaInfo = { title: string; artist: string; artworkUrl: string };

const seekStepSeconds = 5;

/**
 * The song on the lock screen, in the OS media controls and on media keys (Media Session API): title, artist,
 * cover, play / pause and ±5 s. Browsers without it are skipped.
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
    session.metadata = new MediaMetadata({ title, artist, artwork: [{ src: artworkUrl ?? "" }] });

    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ["play", () => void audio.play().catch(() => {})],
      ["pause", () => audio.pause()],
      [
        "seekbackward",
        () => (audio.currentTime = Math.max(0, audio.currentTime - seekStepSeconds)),
      ],
      ["seekforward", () => (audio.currentTime += seekStepSeconds)],
      ["seekto", ({ seekTime }) => seekTime !== undefined && (audio.currentTime = seekTime)],
    ];
    for (const [action, handler] of handlers) session.setActionHandler(action, handler);
    return () => {
      session.metadata = null;
      for (const [action] of handlers) session.setActionHandler(action, null);
    };
  }, [audioRef, title, artist, artworkUrl]);
};
