export type PlacedWord = { row: number; x: number; width: number };
export type LineLayout = { rows: number; words: PlacedWord[] };
export const lyricsAligns = ["left", "center"] as const;
export type LyricsAlign = (typeof lyricsAligns)[number];

/**
 * Wraps a line's words into rows no wider than `maxWidth`, left-aligned (D52) or centred (D55).
 * A word wider than `maxWidth` gets its own row and overflows.
 */
export const layoutLine = (
  texts: readonly string[],
  maxWidth: number,
  measure: (text: string) => number,
  align: LyricsAlign = "left",
): LineLayout => {
  const space = measure(" ");
  const words: PlacedWord[] = [];
  let row = -1;
  let x = 0;

  for (const text of texts) {
    const width = measure(text);
    if (row < 0 || x + space + width > maxWidth) {
      row += 1;
      x = 0;
    } else {
      x += space;
    }
    words.push({ row, x, width });
    x += width;
  }

  if (align === "center") {
    // A row ends where its last word ends.
    const rowWidths: number[] = [];
    for (const word of words) rowWidths[word.row] = word.x + word.width;
    for (const word of words) word.x += (maxWidth - (rowWidths[word.row] ?? 0)) / 2;
  }

  return { rows: row + 1, words };
};
