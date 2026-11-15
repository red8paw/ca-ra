import type { KaraokeSettings } from "./karaoke-settings";

type CoverSprite = { x: number; y: number; size: number; rotation: number };
export type Angles = readonly [number, number, number, number];

// D52: Apple Music's lyrics background. Speeds are radians per 33 ms frame, as in their code.
const speeds = {
  moving: [0.003, -0.008, -0.006, 0.004],
  calm: [0.001, 0.001, 0.001, 0.001],
  still: [0, 0, 0, 0],
} as const;
// A frame after a hidden tab moves at most this much, so the shapes don't jump.
const maxStepSeconds = 0.1;

/** Turns each copy's angle on by `seconds` at the motion's speeds (D55). The angles only move forward, so a
 * change of motion doesn't make the shapes jump. */
export const turn = (
  angles: Angles,
  seconds: number,
  motion: KaraokeSettings["motion"],
): Angles => {
  const frames = Math.min(seconds, maxStepSeconds) * 30;
  const [a, b, c, d] = angles;
  const [sa, sb, sc, sd] = speeds[motion];
  return [a + sa * frames, b + sb * frames, c + sc * frames, d + sd * frames];
};

/**
 * Where to draw the 4 copies of the cover at these angles, biggest first, on a `width` × `height` canvas.
 * Each copy rotates by its angle; the two small ones also circle the centre.
 */
export const coverSprites = (angles: Angles, width: number, height: number): CoverSprite[] => {
  const [a, b, c, d] = angles;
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
