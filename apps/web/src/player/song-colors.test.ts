import { expect, test } from "vitest";
import { defaultShapeColors, pickShapeColors } from "./song-colors";

type Rgb = [number, number, number];
const image = (...pixels: Rgb[]) => new Uint8ClampedArray(pixels.flatMap((rgb) => [...rgb, 255]));
const times = (count: number, rgb: Rgb) => Array.from({ length: count }, () => rgb);

const red: Rgb = [220, 20, 30];
const orange: Rgb = [240, 150, 40];
const green: Rgb = [40, 120, 50];
const blue: Rgb = [70, 110, 220];
const pink: Rgb = [255, 113, 206];
const grey: Rgb = [128, 128, 128];

test.each([
  {
    name: "three colours, by how much of each",
    pixels: [...times(5, blue), ...times(3, red), ...times(2, pink)],
    expected: { circle: "periwinkle", triangle: "coral", zigzag: "pink" },
  },
  // Green leaves are nearer aqua than yellow.
  {
    name: "two colours: the third is a default",
    pixels: [...times(3, orange), ...times(2, green)],
    expected: { circle: "yellow", triangle: "aqua", zigzag: "coral" },
  },
  {
    name: "one colour: the defaults fill in, without repeating it",
    pixels: times(4, red),
    expected: { circle: "coral", triangle: "yellow", zigzag: "aqua" },
  },
  { name: "grey: the defaults", pixels: times(4, grey), expected: defaultShapeColors },
  // Under 5% of the votes is noise.
  {
    name: "a speck of colour",
    pixels: [...times(40, blue), pink],
    expected: { circle: "periwinkle", triangle: "yellow", zigzag: "aqua" },
  },
] as const)("$name", ({ pixels, expected }) => {
  expect(pickShapeColors(image(...pixels))).toEqual(expected);
});
