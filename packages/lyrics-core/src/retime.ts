import type { SyncedLyrics } from "./synced-lyrics";

const ms = (seconds: number) => Math.round(seconds * 1000) / 1000;

/**
 * New timings for one line, from taps (D51): tap i is when word i starts. A word ends when the next
 * one starts; the last word keeps its old length, but ends before the next line starts.
 * Throws a RangeError for taps the player couldn't use (wrong count, backwards, out of the line's place).
 */
export const retimeLine = (
  lyrics: SyncedLyrics,
  lineIndex: number,
  taps: readonly number[],
): SyncedLyrics => {
  const line = lyrics.lines[lineIndex];
  if (!line) throw new RangeError(`No line ${lineIndex}`);
  const count = line.wordEndIndex - line.wordStartIndex + 1;
  const starts = taps.map(ms);
  const first = starts[0];
  if (starts.length !== count || first === undefined) {
    throw new RangeError(`The line has ${count} words, not ${taps.length} taps`);
  }
  if (starts.some((start, i) => start < (starts[i - 1] ?? 0))) {
    throw new RangeError("Taps must go forward");
  }
  // The player finds the current line by binary search: lines stay sorted by start.
  const previousStart = lyrics.lines[lineIndex - 1]?.start ?? 0;
  const nextStart = lyrics.lines[lineIndex + 1]?.start ?? Infinity;
  if (first < previousStart || first > nextStart) {
    throw new RangeError("The line must start between the lines around it");
  }

  const words = lyrics.words.map((word, index) => {
    const start = starts[index - line.wordStartIndex];
    if (start === undefined) return word;
    const end =
      starts[index - line.wordStartIndex + 1] ??
      Math.max(start, Math.min(start + (word.end - word.start), nextStart));
    return { ...word, start, end: ms(end) };
  });
  const end = words[line.wordEndIndex]?.end ?? line.end;
  const lines = lyrics.lines.map((l, i) => (i === lineIndex ? { ...l, start: first, end } : l));
  return { ...lyrics, words, lines };
};
