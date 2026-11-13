export type PlacedWord = { row: number; x: number; width: number };
export type LineLayout = { rows: number; words: PlacedWord[] };

/**
 * Wraps a line's words into rows no wider than `maxWidth` and centers each row.
 * A word wider than `maxWidth` gets its own row and overflows.
 */
export const layoutLine = (
  texts: readonly string[],
  maxWidth: number,
  measure: (text: string) => number,
): LineLayout => {
  const space = measure(" ");
  const words: PlacedWord[] = [];
  const rowWidths: number[] = [];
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
    rowWidths[row] = x;
  }

  return {
    rows: row + 1,
    words: words.map((w) => ({ ...w, x: w.x + (maxWidth - (rowWidths[w.row] ?? 0)) / 2 })),
  };
};
