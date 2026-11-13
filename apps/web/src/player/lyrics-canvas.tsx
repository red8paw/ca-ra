import { createLyricsRenderer } from "@ca-ra/lyrics-core/renderer";
import type { SyncedLyrics } from "@ca-ra/lyrics-core/synced-lyrics";
import { useEffect, useRef, type RefObject } from "react";
import { useTranslation } from "react-i18next";

export const LyricsCanvas = ({
  lyrics,
  audioRef,
}: {
  lyrics: SyncedLyrics;
  audioRef: RefObject<HTMLAudioElement | null>;
}) => {
  const { t } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    // D14: the canvas uses the same theme tokens as the CSS.
    const style = getComputedStyle(canvas);
    const token = (name: string) => style.getPropertyValue(name).trim();
    const renderer = createLyricsRenderer(ctx, lyrics, {
      colors: {
        sung: token("--color-accent"),
        unsung: token("--color-ink"),
        next: token("--color-ink-muted"),
      },
      fontFamily: style.fontFamily,
    });

    // Re-layout only when the size changes, never per frame (v1 lesson).
    const observer = new ResizeObserver(([entry]) => {
      if (entry)
        renderer.resize(entry.contentRect.width, entry.contentRect.height, devicePixelRatio);
    });
    observer.observe(canvas);

    // The time comes from the audio clock, not React state, so React doesn't re-render per frame (v1 lesson).
    // While a new source loads (D42), `currentTime` reads 0: keep the last good time instead.
    let time = 0;
    let frame = 0;
    const loop = () => {
      const audio = audioRef.current;
      if (audio && audio.readyState > HTMLMediaElement.HAVE_NOTHING) time = audio.currentTime;
      renderer.draw(time);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [lyrics, audioRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={t("player.lyrics")}
      className="h-[50svh] min-h-64 w-full rounded-lg bg-surface"
    >
      {/* Screen readers read this text instead of the pixels. */}
      {lyrics.lines.map((line, i) => (
        <p key={i}>{line.text}</p>
      ))}
    </canvas>
  );
};
