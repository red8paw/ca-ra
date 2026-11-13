import { normalise } from "./normalise";

export type TextPart = { text: string; match: boolean };

/** Splits `text` into words and the text between them; a word matches if its normalised form is in `terms`. */
export const highlight = (text: string, terms: string[]): TextPart[] =>
  text
    // The capture group keeps the words in the result: [between, word, between, word, …].
    .split(/([\p{L}\p{M}\p{N}]+)/u)
    .filter((part) => part !== "")
    .map((part) => ({ text: part, match: terms.includes(normalise(part)) }));
