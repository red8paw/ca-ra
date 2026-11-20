import { useEffect, useState } from "react";

/** CSS colours for the player's shapes (D72). */
export type ShapeColors = { circle: string; triangle: string; zigzag: string; stripes: string };

/** The sign-in page's colours, for a thumbnail that can't be loaded or read, or has no colour (black and white). */
export const defaultShapeColors: ShapeColors = {
  circle: "var(--color-yellow)",
  triangle: "var(--color-aqua)",
  zigzag: "var(--color-coral)",
  stripes: "var(--color-ink)",
};

// A bin this grey (max − min channel, of 255) has no hue to keep.
const minChroma = 16;
// Hues closer than this look like the same colour once made bright.
const minHueGap = 30;

const hueOf = ([r, g, b]: number[]) => {
  const [rr = 0, gg = 0, bb = 0] = [r, g, b];
  const max = Math.max(rr, gg, bb);
  const chroma = max - Math.min(rr, gg, bb);
  if (chroma === 0) return 0;
  const sector =
    max === rr
      ? ((gg - bb) / chroma + 6) % 6
      : max === gg
        ? (bb - rr) / chroma + 2
        : (rr - gg) / chroma + 4;
  return sector * 60;
};

const hueDistance = (a: number, b: number) => {
  const d = Math.abs(a - b);
  return Math.min(d, 360 - d);
};

/**
 * The thumbnail's four main hues, as bright as the Memphis colours (D72). Pixels (RGBA) fall into coarse colour
 * bins (4 steps per channel); colourful pixels count more, so a dark background doesn't always win. Grey bins are
 * skipped, and so is a bin whose hue is close to one already picked. A shape takes its bin's average colour, with
 * the lightness and colourfulness of the Memphis palette (CSS relative colour, so the hue stays the cover's).
 */
export const pickShapeColors = (pixels: Uint8ClampedArray): ShapeColors => {
  const bins = new Map<number, { weight: number; r: number; g: number; b: number }>();
  for (let i = 0; i + 2 < pixels.length; i += 4) {
    const [r = 0, g = 0, b = 0] = pixels.subarray(i, i + 3);
    const weight = 16 + Math.max(r, g, b) - Math.min(r, g, b);
    const key = ((r >> 6) << 4) | ((g >> 6) << 2) | (b >> 6);
    const bin = bins.get(key) ?? { weight: 0, r: 0, g: 0, b: 0 };
    bins.set(key, {
      weight: bin.weight + weight,
      r: bin.r + r * weight,
      g: bin.g + g * weight,
      b: bin.b + b * weight,
    });
  }
  const picked: { rgb: number[]; hue: number }[] = [];
  for (const { weight, r, g, b } of [...bins.values()].sort((x, y) => y.weight - x.weight)) {
    const rgb = [r, g, b].map((v) => Math.round(v / weight));
    const hue = hueOf(rgb);
    if (Math.max(...rgb) - Math.min(...rgb) < minChroma) continue;
    if (picked.some((other) => hueDistance(other.hue, hue) < minHueGap)) continue;
    picked.push({ rgb, hue });
  }
  const [main, ...others] = picked;
  if (!main) return defaultShapeColors;
  const bright = (rgb: number[], turn = 0) =>
    `oklch(from rgb(${rgb.join(" ")}) 0.78 max(c, 0.14) ${turn ? `calc(h + ${turn})` : "h"})`;
  // A cover with fewer than four hues: the main hue turned a quarter, a half and three quarters of the way round
  // the colour wheel, so no colour repeats.
  const [
    triangle = bright(main.rgb, 90),
    zigzag = bright(main.rgb, 180),
    stripes = bright(main.rgb, 270),
  ] = others.map(({ rgb }) => bright(rgb));
  return { circle: bright(main.rgb), triangle, zigzag, stripes };
};

/** The shapes' colours from the song's thumbnail; undefined while it loads, the defaults if it can't be read. */
export const useShapeColors = (src: string | undefined) => {
  const [colors, setColors] = useState<{ src: string; colors: ShapeColors }>();
  useEffect(() => {
    if (!src) return;
    const image = new Image();
    // i.ytimg.com allows CORS, so the canvas can read the pixels (an untainted canvas).
    image.crossOrigin = "anonymous";
    image.referrerPolicy = "no-referrer";
    const onLoad = () => {
      let picked = defaultShapeColors;
      try {
        const ctx = document.createElement("canvas").getContext("2d");
        if (ctx) {
          // 32 × 18 pixels are enough for the main colours.
          ctx.canvas.width = 32;
          ctx.canvas.height = 18;
          ctx.drawImage(image, 0, 0, 32, 18);
          picked = pickShapeColors(ctx.getImageData(0, 0, 32, 18).data);
        }
      } catch {
        // A tainted canvas (no CORS header) can't be read: the defaults.
      }
      setColors({ src, colors: picked });
    };
    const onError = () => setColors({ src, colors: defaultShapeColors });
    image.addEventListener("load", onLoad);
    image.addEventListener("error", onError);
    image.src = src;
    return () => {
      image.removeEventListener("load", onLoad);
      image.removeEventListener("error", onError);
    };
  }, [src]);
  // Another song keeps no colours from the last one.
  return colors && colors.src === src ? colors.colors : undefined;
};
