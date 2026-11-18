import { useEffect, useState } from "react";

// D72: the Memphis colours a thumbnail can give. Teal is left out: its hue is aqua's.
const songColors = ["pink", "coral", "yellow", "aqua", "periwinkle"] as const;
export type SongColor = (typeof songColors)[number];
const hues: Record<SongColor, number> = {
  pink: 321,
  coral: 0,
  yellow: 42,
  aqua: 176,
  periwinkle: 226,
};

const hueOf = (r: number, g: number, b: number) => {
  const max = Math.max(r, g, b);
  const chroma = max - Math.min(r, g, b);
  if (chroma === 0) return 0;
  const sector =
    max === r
      ? ((g - b) / chroma + 6) % 6
      : max === g
        ? (b - r) / chroma + 2
        : (r - g) / chroma + 4;
  return sector * 60;
};

const hueDistance = (a: number, b: number) => {
  const d = Math.abs(a - b);
  return Math.min(d, 360 - d);
};

export type ShapeColors = { circle: SongColor; triangle: SongColor; zigzag: SongColor };

/** The sign-in page's colours: when the thumbnail can't be read, or has too few colours. */
export const defaultShapeColors: ShapeColors = {
  circle: "yellow",
  triangle: "aqua",
  zigzag: "coral",
};

/**
 * Each pixel (RGBA) votes for the Memphis colour with the nearest hue, by how colourful it is; grey votes nothing.
 * The circle takes the winner, the triangle the second, the zigzag the third. A colour with under 5% of the votes
 * is noise; the defaults fill its place.
 */
export const pickShapeColors = (pixels: Uint8ClampedArray): ShapeColors => {
  const votes = new Map<SongColor, number>();
  let total = 0;
  for (let i = 0; i + 2 < pixels.length; i += 4) {
    const [r = 0, g = 0, b = 0] = pixels.subarray(i, i + 3);
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);
    const hue = hueOf(r, g, b);
    const nearest = songColors.reduce((best, color) =>
      hueDistance(hues[color], hue) < hueDistance(hues[best], hue) ? color : best,
    );
    votes.set(nearest, (votes.get(nearest) ?? 0) + chroma);
    total += chroma;
  }
  const ranked = [...votes]
    .filter(([, count]) => count >= total * 0.05 && count > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([color]) => color);
  const defaults = Object.values(defaultShapeColors).filter((color) => !ranked.includes(color));
  const [circle, triangle, zigzag] = [...ranked, ...defaults];
  return {
    circle: circle ?? defaultShapeColors.circle,
    triangle: triangle ?? defaultShapeColors.triangle,
    zigzag: zigzag ?? defaultShapeColors.zigzag,
  };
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
