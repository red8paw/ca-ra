import { expect, test } from "vitest";
import { formatTime } from "./format-time";

test.each([
  [0, "0:00"],
  [9.99, "0:09"],
  [61, "1:01"],
  [217.6, "3:37"],
  [3600, "60:00"],
  [Number.NaN, "0:00"], // <audio> duration before metadata
  [-1, "0:00"],
])("%s s → %s", (seconds, text) => {
  expect(formatTime(seconds)).toBe(text);
});
