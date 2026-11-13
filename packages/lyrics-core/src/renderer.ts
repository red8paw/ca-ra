import { layoutLine, type LineLayout } from "./layout";
import type { SyncedLyrics } from "./synced-lyrics";
import { currentLineIndex, wordProgress } from "./timeline";

/** The parts of a 2D context the renderer uses, so tests can pass a fake. */
export type LyricsContext = Pick<
  CanvasRenderingContext2D,
  | "font"
  | "fillStyle"
  | "textBaseline"
  | "setTransform"
  | "clearRect"
  | "measureText"
  | "fillText"
  | "save"
  | "restore"
  | "beginPath"
  | "rect"
  | "clip"
> & { canvas: { width: number; height: number } };

export type LyricsColors = { sung: string; unsung: string; next: string };

export type LyricsRenderer = {
  /** Call when the canvas's CSS size changes. Measures and wraps all lines once. */
  resize: (cssWidth: number, cssHeight: number, pixelRatio: number) => void;
  /** Call every animation frame with the audio time. Draws the current and the next line. */
  draw: (time: number) => void;
};

export const createLyricsRenderer = (
  ctx: LyricsContext,
  lyrics: SyncedLyrics,
  { colors, fontFamily }: { colors: LyricsColors; fontFamily: string },
): LyricsRenderer => {
  let width = 0;
  let height = 0;
  let padding = 0;
  let lineHeight = 0;
  let layouts: LineLayout[] = [];
  let lastTime = Number.NaN;

  const lineWords = (index: number) => {
    const line = lyrics.lines[index];
    return line ? lyrics.words.slice(line.wordStartIndex, line.wordEndIndex + 1) : [];
  };

  const resize: LyricsRenderer["resize"] = (cssWidth, cssHeight, pixelRatio) => {
    width = cssWidth;
    height = cssHeight;
    // Setting the canvas size resets the context, so the scale and font are set after it.
    ctx.canvas.width = Math.round(cssWidth * pixelRatio);
    ctx.canvas.height = Math.round(cssHeight * pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const fontSize = Math.min(40, Math.max(18, cssWidth / 16));
    padding = fontSize;
    lineHeight = fontSize * 1.4;
    ctx.font = `600 ${fontSize}px ${fontFamily}`;
    ctx.textBaseline = "middle";

    // Layout is cached here, so a frame never measures text (v1 lesson: no layout work per frame).
    const measure = (text: string) => ctx.measureText(text).width;
    layouts = lyrics.lines.map((_, i) =>
      layoutLine(
        lineWords(i).map((w) => w.text),
        cssWidth - padding * 2,
        measure,
      ),
    );
    lastTime = Number.NaN;
  };

  const fill = (color: string, text: string, x: number, y: number) => {
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  };

  const drawLine = (index: number, top: number, isCurrent: boolean, time: number) => {
    const layout = layouts[index];
    if (!layout) return;
    lineWords(index).forEach((word, i) => {
      const placed = layout.words[i];
      if (!placed) return;
      const x = padding + placed.x;
      const y = top + (placed.row + 0.5) * lineHeight;

      if (!isCurrent) return fill(colors.next, word.text, x, y);
      const progress = wordProgress(word, time);
      if (progress >= 1) return fill(colors.sung, word.text, x, y);
      fill(colors.unsung, word.text, x, y);
      if (progress > 0) {
        // The wipe: the sung color, clipped to the sung part of the word.
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y - lineHeight / 2, placed.width * progress, lineHeight);
        ctx.clip();
        fill(colors.sung, word.text, x, y);
        ctx.restore();
      }
    });
  };

  const draw: LyricsRenderer["draw"] = (time) => {
    // A paused song doesn't redraw.
    if (time === lastTime) return;
    lastTime = time;
    ctx.clearRect(0, 0, width, height);

    // Before the first line starts, show the first line as the current one.
    const current = Math.max(0, currentLineIndex(lyrics.lines, time));
    const currentRows = layouts[current]?.rows ?? 0;
    const nextRows = layouts[current + 1]?.rows ?? 0;
    const gap = nextRows > 0 ? lineHeight / 2 : 0;
    const top = (height - (currentRows + nextRows) * lineHeight - gap) / 2;

    drawLine(current, top, true, time);
    drawLine(current + 1, top + currentRows * lineHeight + gap, false, time);
  };

  return { resize, draw };
};
