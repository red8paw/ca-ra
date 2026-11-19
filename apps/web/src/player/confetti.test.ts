import { expect, test } from "vitest";
import { scatterConfetti } from "./confetti";

const colors = ["red", "blue", "green", "yellow"];
const seeds = Array.from({ length: 200 }, (_, i) => `song-${i}`);

test("the same song always gets the same pieces", () => {
  expect(scatterConfetti("song-1", colors, 11)).toEqual(scatterConfetti("song-1", colors, 11));
  expect(scatterConfetti("song-1", colors, 11)).not.toEqual(scatterConfetti("song-2", colors, 11));
});

test("4–7 pieces in different spots and shapes, 30–50 px, in a cover colour", () => {
  for (const seed of seeds) {
    const pieces = scatterConfetti(seed, colors, 11);
    expect(pieces.length).toBeGreaterThanOrEqual(4);
    expect(pieces.length).toBeLessThanOrEqual(7);
    expect(new Set(pieces.map((piece) => piece.spot)).size).toBe(pieces.length);
    expect(new Set(pieces.map((piece) => piece.shape)).size).toBe(pieces.length);
    for (const piece of pieces) {
      expect(piece.spot).toBeLessThan(11);
      expect(piece.size).toBeGreaterThanOrEqual(30);
      expect(piece.size).toBeLessThanOrEqual(50);
      expect(colors).toContain(piece.color);
    }
  }
});

test("every count from 4 to 7 happens", () => {
  const counts = new Set(seeds.map((seed) => scatterConfetti(seed, colors, 11).length));
  expect([...counts].sort((a, b) => a - b)).toEqual([4, 5, 6, 7]);
});

test("never more pieces than free spots", () => {
  expect(scatterConfetti("song-1", colors, 2)).toHaveLength(2);
});
