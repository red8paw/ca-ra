import { ApiError } from "@ca-ra/supabase-api";
import { expect, test } from "vitest";
import { retry } from "./retry";

test.each([
  ["an ApiError, first failure", new ApiError("unauthenticated"), 0, false],
  ["a network error, first failure", new TypeError("Failed to fetch"), 0, true],
  ["a network error, third failure", new TypeError("Failed to fetch"), 3, false],
])("%s → retry: %s", (_, error, failureCount, expected) => {
  expect(retry(failureCount, error)).toBe(expected);
});
