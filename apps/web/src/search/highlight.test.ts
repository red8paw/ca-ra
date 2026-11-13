import { expect, test } from "vitest";
import { highlight } from "./highlight";

const marked = (text: string, terms: string[]) =>
  highlight(text, terms)
    .map((part) => (part.match ? `[${part.text}]` : part.text))
    .join("");

test.each([
  ["one word", "Lạc Trôi", ["troi"], "Lạc [Trôi]"],
  ["every match", "Đen, JustaTee", ["den", "justatee"], "[Đen], [JustaTee]"],
  ["no match", "Perfect", ["shape"], "Perfect"],
  ["words split by punctuation", "Sơn Tùng M-TP", ["tp"], "Sơn Tùng M-[TP]"],
  ["a whole word only", "Someone", ["one"], "Someone"],
])("%s", (_, text, terms, expected) => {
  expect(marked(text, terms)).toBe(expected);
});

test("keeps every character of the text", () => {
  const text = "  Bài Này Chill Phết!  ";
  expect(
    highlight(text, ["chill"])
      .map((part) => part.text)
      .join(""),
  ).toBe(text);
});
