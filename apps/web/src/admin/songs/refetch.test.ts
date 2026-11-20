import { expect, test } from "vitest";
import { refetchWhileActive } from "./refetch";

test.each([
  { statuses: [], expected: false },
  { statuses: [undefined, "succeeded", "failed"], expected: false },
  { statuses: ["failed", "queued"], expected: 5000 },
  { statuses: ["running"], expected: 5000 },
] as const)("$statuses → $expected", ({ statuses, expected }) => {
  expect(refetchWhileActive([...statuses])).toBe(expected);
});
