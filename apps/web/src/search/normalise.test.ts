import { expect, test } from "vitest";
import { normalise } from "./normalise";

test.each([
  ["lowercase", "Shape of You", "shape of you"],
  ["đ and Đ", "Đen đá", "den da"],
  ["tone marks", "Lạc Trôi", "lac troi"],
  ["horn and breve", "Ước Mơ Ăn", "uoc mo an"],
  ["text that is already split (NFD)", "Ngã Tư".normalize("NFD"), "nga tu"],
  ["ASCII stays the same", "m-tp 2025", "m-tp 2025"],
])("%s", (_, input, expected) => {
  expect(normalise(input)).toBe(expected);
});
