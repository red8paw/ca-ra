import type { LyricLine, LyricWord } from "./synced-lyrics";

// D41: the highlight follows the JSON timestamps exactly. A word with no duration (start >= end)
// still gets a short wipe, so it doesn't flash.
const zeroLengthWipeSeconds = 0.1;

/** How much of the word is sung at `time`: 0 before it starts, 1 once it ends. */
export const wordProgress = (word: Pick<LyricWord, "start" | "end">, time: number): number => {
  const duration = word.end > word.start ? word.end - word.start : zeroLengthWipeSeconds;
  return Math.min(1, Math.max(0, (time - word.start) / duration));
};

/** The last line that has started at `time`, or -1 before the first one. `lines` are sorted by start. */
export const currentLineIndex = (
  lines: readonly Pick<LyricLine, "start">[],
  time: number,
): number => {
  let low = 0;
  let high = lines.length - 1;
  let found = -1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if ((lines[mid]?.start ?? Infinity) <= time) {
      found = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return found;
};
