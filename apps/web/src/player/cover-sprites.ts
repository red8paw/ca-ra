export type CoverSprite = { x: number; y: number; size: number; rotation: number };

// D52: Apple Music's lyrics background. Speeds are radians per 33 ms frame, as in their code.
const speeds = {
  normal: [0.003, -0.008, -0.006, 0.004],
  reduced: [0.001, 0.001, 0.001, 0.001],
} as const;

/**
 * Where to draw the 4 copies of the cover at `seconds`, biggest first, on a `width` × `height` canvas.
 * Each copy rotates at its own speed; the two small ones also circle the centre.
 */
export const coverSprites = (
  seconds: number,
  width: number,
  height: number,
  reducedMotion: boolean,
): CoverSprite[] => {
  const frames = seconds * 30;
  const [sa, sb, sc, sd] = reducedMotion ? speeds.reduced : speeds.normal;
  const [a, b, c, d] = [sa * frames, sb * frames, sc * frames, sd * frames];
  const cx = width / 2;
  const cy = height / 2;
  const orbit = width / 4;
  return [
    { x: cx, y: cy, size: width * 1.25, rotation: a },
    { x: width / 2.5, y: height / 2.5, size: width * 0.8, rotation: b },
    {
      x: cx + orbit * Math.cos(c * 0.75),
      y: cy + orbit * Math.sin(c * 0.75),
      size: width * 0.5,
      rotation: -c,
    },
    {
      x: cx + width * 0.05 + orbit * Math.cos(d * 0.75),
      y: cy + width * 0.05 + orbit * Math.sin(d * 0.75),
      size: width * 0.25,
      rotation: -d,
    },
  ];
};
