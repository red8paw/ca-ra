/** Folds text for search: lowercase, đ → d, no accents. "Đi Về Nhà" → "di ve nha". */
export const normalise = (text: string): string =>
  // đ is its own letter, not d + a mark, so NFD doesn't split it.
  text.toLowerCase().replaceAll("đ", "d").normalize("NFD").replace(/\p{M}/gu, "");
