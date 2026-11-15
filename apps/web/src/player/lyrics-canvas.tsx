import { createLyricsRenderer } from "@ca-ra/lyrics-core/renderer";
import type { SyncedLyrics } from "@ca-ra/lyrics-core/synced-lyrics";
import { useEffect, useRef, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { seek } from "./switch-source";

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

    // D54: the canvas uses the same tokens as the CSS. They are light-dark() values, which only a colour
    // property resolves, so each is read through `color`.
    const style = getComputedStyle(canvas);
    const token = (name: string) => {
      canvas.style.color = `var(${name})`;
      const color = style.color;
      canvas.style.removeProperty("color");
      return color;
    };
    const renderer = createLyricsRenderer(ctx, lyrics, {
      colors: { sung: token("--color-ink"), unsung: token("--color-ink-faint") },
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

    // Click a line to sing from it.
    const controller = new AbortController();
    canvas.addEventListener(
      "click",
      (event) => {
        const audio = audioRef.current;
        const start = renderer.lineStartAt(event.offsetY);
        if (audio && start !== undefined) seek(audio, start);
      },
      { signal: controller.signal },
    );

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controller.abort();
    };
  }, [lyrics, audioRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={t("player.lyrics")}
      // D52: lines fade out towards the bottom edge.
      className="h-[60svh] min-h-80 w-full cursor-pointer mix-blend-plus-lighter [mask-image:linear-gradient(black_65%,transparent)]"
    >
      {/* Screen readers read this text instead of the pixels. */}
      {lyrics.lines.map((line, i) => (
        <p key={i}>{line.text}</p>
      ))}
    </canvas>
  );
};
