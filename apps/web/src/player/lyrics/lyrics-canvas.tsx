import { createLyricsRenderer } from "@ca-ra/lyrics-core/renderer";
import type { SyncedLyrics } from "@ca-ra/lyrics-core/synced-lyrics";
import { useEffect, useRef, useSyncExternalStore, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { fontScales, useKaraokeSettings } from "../settings/karaoke-settings";
import { useLyricsFontFamily } from "./lyrics-fonts";
import { seek } from "../audio/switch-source";

// The tokens are read when a renderer is built: a theme change (a picked one, or the system's) builds a new one.
const subscribeTheme = (onChange: () => void) => {
  const system = matchMedia("(prefers-color-scheme: dark)");
  system.addEventListener("change", onChange);
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => {
    system.removeEventListener("change", onChange);
    observer.disconnect();
  };
};
const themeSnapshot = () =>
  `${document.documentElement.dataset.theme} ${matchMedia("(prefers-color-scheme: dark)").matches}`;

export const LyricsCanvas = ({
  lyrics,
  audioRef,
  delayRef,
}: {
  lyrics: SyncedLyrics;
  audioRef: RefObject<HTMLAudioElement | null>;
  /** Seconds the sound comes out after `currentTime` (the pitch shift, D57). */
  delayRef: RefObject<number>;
}) => {
  const { t } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { font, size, align, sungColor } = useKaraokeSettings();
  const theme = useSyncExternalStore(subscribeTheme, themeSnapshot);
  const fontFamily = useLyricsFontFamily(font, lyrics.lines.map((line) => line.text).join(" "));

  // INTERVIEW: a correct useEffect: it syncs with systems outside React (canvas, rAF, ResizeObserver) and cleans them up.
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
    const sung = { white: "--color-ink", teal: "--color-lyrics-teal", accent: "--color-accent" }[
      sungColor
    ];
    const renderer = createLyricsRenderer(ctx, lyrics, {
      colors: {
        sung: token(sung),
        unsung: token("--color-ink-faint"),
      },
      fontFamily: fontFamily || style.fontFamily,
      fontScale: fontScales[size],
      align,
    });

    // INTERVIEW: layout (measure words, wrap lines) is expensive: only on resize. Per frame = only draw.
    // Re-layout only when the size changes, never per frame (v1 lesson).
    const observer = new ResizeObserver(([entry]) => {
      if (entry)
        renderer.resize(entry.contentRect.width, entry.contentRect.height, devicePixelRatio);
    });
    observer.observe(canvas);

    // INTERVIEW: 60 frames/s: setState per frame = 60 React renders/s. Here React renders once; the loop reads audio.currentTime and draws the canvas directly.
    // The time comes from the audio clock, not React state, so React doesn't re-render per frame (v1 lesson).
    // While a new source loads (D42), `currentTime` reads 0: keep the last good time instead.
    let time = 0;
    let frame = 0;
    const loop = () => {
      const audio = audioRef.current;
      if (audio && audio.readyState > HTMLMediaElement.HAVE_NOTHING)
        time = audio.currentTime - delayRef.current;
      renderer.draw(time);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    // Click a line to sing from it. A click that closes a popover (the lyrics settings) only closes it: the
    // popover is gone by the click, so check at pointerdown.
    const controller = new AbortController();
    let closedPopover = false;
    canvas.addEventListener(
      "pointerdown",
      () => {
        closedPopover = document.querySelector(":popover-open") !== null;
      },
      { signal: controller.signal },
    );
    canvas.addEventListener(
      "click",
      (event) => {
        const audio = audioRef.current;
        const start = renderer.lineStartAt(event.offsetY);
        if (audio && start !== undefined && !closedPopover) seek(audio, start);
      },
      { signal: controller.signal },
    );

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controller.abort();
    };
    // A settings change builds a new renderer: it is rare, and the layout depends on all of them.
  }, [lyrics, audioRef, delayRef, fontFamily, size, align, sungColor, theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={t("player.lyrics")}
      // D52: lines fade out towards the bottom edge. forced-color-adjust-none: in forced colours (Windows high
      // contrast) `color` would read the system colour, and the tokens are read through it (D54).
      className="h-[var(--lyrics-height,60svh)] min-h-80 w-full fullscreen:min-h-0 fullscreen:flex-1 cursor-pointer forced-color-adjust-none [mask-image:linear-gradient(black_65%,transparent)]"
    >
      {/* Screen readers read this text instead of the pixels. */}
      {lyrics.lines.map((line, i) => (
        <p key={i}>{line.text}</p>
      ))}
    </canvas>
  );
};
