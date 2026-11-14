import { expect, test } from "vitest";
import { coverSprites } from "./cover-sprites";

test("at 0 s the copies are not rotated, biggest first", () => {
  const sprites = coverSprites(0, 100, 50, false);
  expect(sprites.map((s) => s.size)).toEqual([125, 80, 50, 25]);
  expect(sprites.every((s) => s.rotation === 0)).toBe(true);
  expect(sprites[2]).toMatchObject({ x: 75, y: 25 }); // on its orbit, a quarter of the width right of centre
});

test("each copy rotates at its own speed; reduced motion is slow and the same for all", () => {
  expect(coverSprites(1, 100, 50, false).map((s) => s.rotation)).toEqual([
    expect.closeTo(0.09),
    expect.closeTo(-0.24),
    expect.closeTo(0.18),
    expect.closeTo(-0.12),
  ]);
  expect(coverSprites(1, 100, 50, true).map((s) => Math.abs(s.rotation))).toEqual(
    Array(4).fill(expect.closeTo(0.03)),
  );
});
