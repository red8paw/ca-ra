import { expect, test } from "vitest";
import { pickSongColor } from "./song-color";

const image = (...pixels: [number, number, number][]) =>
  new Uint8ClampedArray(pixels.flatMap((rgb) => [...rgb, 255]));

test.each([
  { name: "pink", rgb: [255, 113, 206], expected: "pink" },
  { name: "red", rgb: [220, 20, 30], expected: "coral" },
  { name: "orange", rgb: [240, 150, 40], expected: "yellow" },
  { name: "green leaves", rgb: [40, 120, 50], expected: "aqua" },
  { name: "sky blue", rgb: [70, 110, 220], expected: "periwinkle" },
  { name: "grey", rgb: [128, 128, 128], expected: "pink" },
] as const)("a $name cover is $expected", ({ rgb, expected }) => {
  expect(pickSongColor(image([...rgb]))).toBe(expected);
});

test("a few colourful pixels beat many dull ones", () => {
  const dullBlue = Array.from({ length: 10 }, (): [number, number, number] => [100, 100, 110]);
  expect(pickSongColor(image(...dullBlue, [255, 200, 0]))).toBe("yellow");
});
