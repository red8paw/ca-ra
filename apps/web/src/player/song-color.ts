import { useEffect, useState } from "react";

// D72: the Memphis colours a song can take. Teal is left out: its hue is aqua's.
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

/** Each pixel (RGBA) votes for the Memphis colour with the nearest hue, by how colourful it is; grey votes nothing. */
export const pickSongColor = (pixels: Uint8ClampedArray): SongColor => {
  const votes = new Map<SongColor, number>();
  for (let i = 0; i + 2 < pixels.length; i += 4) {
    const [r = 0, g = 0, b = 0] = pixels.subarray(i, i + 3);
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);
    const hue = hueOf(r, g, b);
    const nearest = songColors.reduce((best, color) =>
      hueDistance(hues[color], hue) < hueDistance(hues[best], hue) ? color : best,
    );
    votes.set(nearest, (votes.get(nearest) ?? 0) + chroma);
  }
  // A grey cover: pink, the logo's colour.
  return [...votes].reduce((best, vote) => (vote[1] > best[1] ? vote : best), ["pink", 0])[0];
};

/** The song's colour from its thumbnail; undefined until it loads, or if it can't be read. */
export const useSongColor = (src: string | undefined) => {
  const [color, setColor] = useState<{ src: string; color: SongColor }>();
  useEffect(() => {
    if (!src) return;
    const image = new Image();
    // i.ytimg.com allows CORS, so the canvas can read the pixels (an untainted canvas).
    image.crossOrigin = "anonymous";
    image.referrerPolicy = "no-referrer";
    // An image that fails to load leaves no colour: the plain paper.
    const onLoad = () => {
      const ctx = document.createElement("canvas").getContext("2d");
      if (!ctx) return;
      // 32 × 18 pixels are enough for the main colour.
      ctx.canvas.width = 32;
      ctx.canvas.height = 18;
      ctx.drawImage(image, 0, 0, 32, 18);
      setColor({ src, color: pickSongColor(ctx.getImageData(0, 0, 32, 18).data) });
    };
    image.addEventListener("load", onLoad);
    image.src = src;
    return () => image.removeEventListener("load", onLoad);
  }, [src]);
  // Another song keeps no colour from the last one.
  return color && color.src === src ? color.color : undefined;
};
