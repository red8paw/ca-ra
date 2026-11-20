import { confettiShapes, type ConfettiShape } from "../../components/confetti-shapes";

export type ConfettiPiece = {
  /** Index into the caller's list of free spots. */
  spot: number;
  shape: ConfettiShape;
  /** Width and height in px. */
  size: number;
  color: string;
  /** Degrees. */
  turn: number;
  /** One drift, in seconds. */
  seconds: number;
};

/** Numbers in [0, 1) from a string seed: the same song always gets the same pieces (FNV-1a hash, mulberry32). */
const seededRandom = (seed: string) => {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ (char.codePointAt(0) ?? 0), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const shuffled = <T>(items: readonly T[], random: () => number) => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
  }
  return copy;
};

/**
 * D72: 4–7 small shapes for a song, each in a different free spot and a different shape, 30–50 px, turned at
 * random, in one of the cover's colours.
 */
export const scatterConfetti = (
  seed: string,
  colors: readonly string[],
  spotCount: number,
): ConfettiPiece[] => {
  const random = seededRandom(seed);
  const count = Math.min(4 + Math.floor(random() * 4), spotCount, confettiShapes.length);
  const spots = shuffled([...Array(spotCount).keys()], random);
  const shapes = shuffled(confettiShapes, random);
  return Array.from({ length: count }, (_, i) => ({
    spot: spots[i] ?? 0,
    shape: shapes[i] ?? "diamond",
    size: 30 + Math.floor(random() * 21),
    color: colors[Math.floor(random() * colors.length)] ?? "currentColor",
    turn: Math.floor(random() * 360),
    seconds: 5 + Math.floor(random() * 5),
  }));
};
