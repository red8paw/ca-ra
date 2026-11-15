import { expect, test } from "vitest";
import { coverSprites, turn, type Angles } from "./cover-sprites";

const zero: Angles = [0, 0, 0, 0];

test("at angle 0 the copies are not rotated, biggest first", () => {
  const sprites = coverSprites(zero, 100, 50);
  expect(sprites.map((s) => s.size)).toEqual([125, 80, 50, 25]);
  expect(sprites.every((s) => s.rotation === 0)).toBe(true);
  expect(sprites[2]).toMatchObject({ x: 75, y: 25 }); // on its orbit, a quarter of the width right of centre
});

test.each([
  { motion: "moving", expected: [0.009, -0.024, -0.018, 0.012] },
  { motion: "calm", expected: [0.003, 0.003, 0.003, 0.003] },
  { motion: "still", expected: [0, 0, 0, 0] },
] as const)("$motion: each copy turns at its own speed", ({ motion, expected }) => {
  // 0.1 s = 3 frames of 33 ms.
  expect(turn(zero, 0.1, motion)).toEqual(expected.map((e) => expect.closeTo(e)));
});

test("turning goes on from the current angles: a change of motion doesn't jump", () => {
  const moved = turn(zero, 0.1, "moving");
  expect(turn(moved, 0.1, "calm")[0]).toBeCloseTo(0.009 + 0.003);
});

test("a long gap (a hidden tab) moves no more than 0.1 s", () => {
  expect(turn(zero, 60, "moving")).toEqual(turn(zero, 0.1, "moving"));
});
