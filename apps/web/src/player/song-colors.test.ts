import { expect, test } from "vitest";
import { defaultShapeColors, pickShapeColors } from "./song-colors";

type Rgb = [number, number, number];
const image = (...pixels: Rgb[]) => new Uint8ClampedArray(pixels.flatMap((rgb) => [...rgb, 255]));
const times = (count: number, rgb: Rgb) => Array.from({ length: count }, () => rgb);
const bright = (rgb: string, turn = "h") => `oklch(from rgb(${rgb}) 0.78 max(c, 0.14) ${turn})`;

const blue: Rgb = [70, 110, 220];
const red: Rgb = [220, 20, 30];
const green: Rgb = [40, 160, 60];
const grey: Rgb = [128, 128, 128];
const nearBlack: Rgb = [20, 20, 20];

test.each([
  {
    name: "the three biggest hues, made bright",
    pixels: [...times(5, blue), ...times(3, red), ...times(2, green)],
    expected: {
      circle: bright("70 110 220"),
      triangle: bright("220 20 30"),
      zigzag: bright("40 160 60"),
    },
  },
  {
    name: "close colours share a bin, and the shape takes their average",
    pixels: [...times(3, [200, 100, 0]), ...times(3, [220, 120, 20]), ...times(2, blue), red],
    expected: {
      circle: bright("210 110 10"),
      triangle: bright("70 110 220"),
      zigzag: bright("220 20 30"),
    },
  },
  // Weights: grey 10 × 16, near-black 10 × 16; they have no hue.
  {
    name: "grey and black are skipped",
    pixels: [...times(10, grey), ...times(10, nearBlack), red, blue, green],
    expected: {
      circle: bright("220 20 30"),
      triangle: bright("70 110 220"),
      zigzag: bright("40 160 60"),
    },
  },
  // Dark red and red are two bins but one hue once bright.
  {
    name: "a hue close to one already picked is skipped",
    pixels: [...times(3, red), ...times(2, [120, 10, 20]), blue, green],
    expected: {
      circle: bright("220 20 30"),
      triangle: bright("70 110 220"),
      zigzag: bright("40 160 60"),
    },
  },
  {
    name: "one hue: the others are it turned round the colour wheel",
    pixels: times(4, red),
    expected: {
      circle: bright("220 20 30"),
      triangle: bright("220 20 30", "calc(h + 120)"),
      zigzag: bright("220 20 30", "calc(h + 240)"),
    },
  },
  {
    name: "two hues: the third is the main one turned",
    pixels: [...times(4, red), blue],
    expected: {
      circle: bright("220 20 30"),
      triangle: bright("70 110 220"),
      zigzag: bright("220 20 30", "calc(h + 240)"),
    },
  },
  {
    name: "black and white: the defaults",
    pixels: [...times(4, grey), nearBlack],
    expected: defaultShapeColors,
  },
] as const)("$name", ({ pixels, expected }) => {
  expect(pickShapeColors(image(...pixels))).toEqual(expected);
});
