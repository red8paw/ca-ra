import { layoutLine, type LineLayout, type LyricsAlign } from "./layout";
import type { SyncedLyrics } from "./synced-lyrics";
import { currentLineIndex, lyricItems, wordProgress, type LyricItem } from "./timeline";

/** The parts of a 2D context the renderer uses, so tests can pass a fake. */
export type LyricsContext = Pick<
  CanvasRenderingContext2D,
  | "font"
  | "fillStyle"
  | "globalAlpha"
  | "textBaseline"
  | "setTransform"
  | "clearRect"
  | "measureText"
  | "fillText"
  | "createLinearGradient"
  | "beginPath"
  | "arc"
  | "fill"
> & { canvas: { width: number; height: number } };

export type LyricsColors = { sung: string; unsung: string };

export type LyricsOptions = {
  colors: LyricsColors;
  fontFamily: string;
  /** Multiplies the font size the canvas gives (D55, D76). */
  fontScale?: number;
  align?: LyricsAlign;
};

export type LyricsRenderer = {
  /** Call when the canvas's CSS size changes. Measures and wraps all lines once. */
  resize: (cssWidth: number, cssHeight: number, pixelRatio: number) => void;
  /** Call every animation frame with the audio time. Draws the visible part of the list. */
  draw: (time: number) => void;
  /** The start time of the line drawn at `y` (CSS px from the canvas top) in the last frame, if any. */
  lineStartAt: (y: number) => number | undefined;
};

// D52 (docs/decisions/player-look.md). Everything on screen is a function of the audio time, so a seek or a pause
// needs no animation state.
const leadSeconds = 0.25; // the list starts to move a little before the next line starts
const scrollSeconds = 0.5;
const staggerSeconds = 0.05; // each line further down starts to move this much later
const maxStaggeredLines = 4; // lines further down move with the 4th
const longestMoveSeconds = scrollSeconds + maxStaggeredLines * staggerSeconds;
const anchor = 0.2; // the current item's top, as a share of the canvas height

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const easeOut = (p: number) => 1 - (1 - p) ** 3;

export const createLyricsRenderer = (
  ctx: LyricsContext,
  lyrics: SyncedLyrics,
  { colors, fontFamily, fontScale = 1, align = "left" }: LyricsOptions,
): LyricsRenderer => {
  const items: LyricItem[] = lyricItems(lyrics.lines);
  let width = 0;
  let height = 0;
  let fontSize = 0;
  let rowHeight = 0;
  let layouts: LineLayout[] = [];
  let tops: number[] = [];
  let heights: number[] = [];
  let gap = 0; // between items
  let lastTime = Number.NaN;
  let drawnTops: number[] = []; // per item, NaN when not drawn

  // Built once, not per frame.
  const wordsByLine = lyrics.lines.map((line) =>
    lyrics.words.slice(line.wordStartIndex, line.wordEndIndex + 1),
  );
  const lineWords = (index: number) => wordsByLine[index] ?? [];

  const resize: LyricsRenderer["resize"] = (cssWidth, cssHeight, pixelRatio) => {
    width = cssWidth;
    height = cssHeight;
    // Setting the canvas size resets the context, so the scale and font are set after it.
    ctx.canvas.width = Math.round(cssWidth * pixelRatio);
    ctx.canvas.height = Math.round(cssHeight * pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    // D76: about 38 letters fit in a row and about 5 lines on the screen, so full screen gets bigger text.
    fontSize = Math.max(20, Math.min(cssWidth / 20, cssHeight / 10)) * fontScale;
    rowHeight = fontSize * 1.25;
    ctx.font = `700 ${fontSize}px ${fontFamily}`;
    ctx.textBaseline = "middle";

    // Layout is cached here, so a frame never measures text (v1 lesson: no layout work per frame).
    const measure = (text: string) => ctx.measureText(text).width;
    layouts = lyrics.lines.map((_, i) =>
      layoutLine(
        lineWords(i).map((w) => w.text),
        cssWidth,
        measure,
        align,
      ),
    );
    heights = items.map((item) =>
      item.kind === "line" ? (layouts[item.line]?.rows ?? 0) * rowHeight : rowHeight,
    );
    gap = fontSize * 0.8;
    let top = 0;
    tops = heights.map((h) => {
      const itemTop = top;
      top += h + gap;
      return itemTop;
    });
    lastTime = Number.NaN;
  };

  const drawLine = (index: number, top: number, time: number) => {
    const layout = layouts[index];
    if (!layout) return;
    lineWords(index).forEach((word, i) => {
      const placed = layout.words[i];
      if (!placed) return;
      const y = top + (placed.row + 0.5) * rowHeight;
      const progress = wordProgress(word, time);
      if (progress <= 0 || progress >= 1) {
        ctx.fillStyle = progress >= 1 ? colors.sung : colors.unsung;
      } else {
        // The soft wipe: a short gradient edge sweeps from before the word to after it.
        const edge = fontSize * 0.6;
        const middle = placed.x - edge / 2 + (placed.width + edge) * progress;
        const gradient = ctx.createLinearGradient(middle - edge / 2, 0, middle + edge / 2, 0);
        gradient.addColorStop(0, colors.sung);
        gradient.addColorStop(1, colors.unsung);
        ctx.fillStyle = gradient;
      }
      ctx.fillText(word.text, placed.x, y);
    });
  };

  const drawCountdown = (item: { start: number; end: number }, top: number, time: number) => {
    const third = (item.end - item.start) / 3;
    const radius = fontSize * 0.14;
    const step = radius * 3.2;
    const left = align === "center" ? (width - 2 * step - 2 * radius) / 2 : 0;
    const alpha = ctx.globalAlpha;
    for (let dot = 0; dot < 3; dot += 1) {
      const x = left + radius + dot * step;
      const lit = clamp01((time - item.start - dot * third) / third);
      // Each dot goes from translucent to opaque in its third of the pause.
      for (const [color, dotAlpha] of [
        [colors.unsung, alpha],
        [colors.sung, alpha * lit],
      ] as const) {
        if (dotAlpha <= 0) continue;
        ctx.globalAlpha = dotAlpha;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, top + rowHeight / 2, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = alpha;
  };

  const draw: LyricsRenderer["draw"] = (time) => {
    // A paused song doesn't redraw.
    if (time === lastTime) return;
    lastTime = time;
    ctx.clearRect(0, 0, width, height);
    drawnTops = items.map(() => Number.NaN);

    const current = Math.max(0, currentLineIndex(items, time + leadSeconds));
    const start = items[current]?.start ?? 0;
    const movedAt = start - leadSeconds;
    const to = tops[current] ?? 0;
    const from = tops[current - 1] ?? to;
    // Lines closer together than a whole move: speed it up, so it ends before the next move starts.
    const room = start - (items[current - 1]?.start ?? -Infinity);
    const speed = Math.max(1, longestMoveSeconds / room);

    items.forEach((item, i) => {
      // Staggered scroll: lines further down follow a little later.
      const delay = Math.min(maxStaggeredLines, Math.max(0, i - current + 1)) * staggerSeconds;
      const moved = easeOut(clamp01(((time - movedAt) * speed - delay) / scrollSeconds));
      const top = height * anchor + (tops[i] ?? 0) - (from + (to - from) * moved);
      // Lines above the current one fade out as they leave.
      const alpha = i >= current ? 1 : i === current - 1 ? 1 - moved : 0;
      if (alpha <= 0 || top > height || top + (heights[i] ?? 0) < 0) return;

      ctx.globalAlpha = alpha;
      drawnTops[i] = top;
      if (item.kind === "line") drawLine(item.line, top, time);
      else drawCountdown(item, top, time);
    });
    ctx.globalAlpha = 1;
  };

  const lineStartAt: LyricsRenderer["lineStartAt"] = (y) => {
    // The canvas's CSS mask fades the bottom out: what can't be seen can't be clicked.
    if (y > height * 0.9) return undefined;
    // Half the gap above and below each line counts too, so there is no dead space between lines.
    const i = items.findIndex((item, i) => {
      const top = (drawnTops[i] ?? Number.NaN) - gap / 2;
      return item.kind === "line" && y >= top && y < top + (heights[i] ?? 0) + gap;
    });
    const item = items[i];
    return item?.kind === "line" ? lyrics.lines[item.line]?.start : undefined;
  };

  return { resize, draw, lineStartAt };
};
