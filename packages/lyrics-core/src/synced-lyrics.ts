import { z } from "zod";

// karaoke.json v2.0 (docs/custom-lyrics-json.md in ca-ra-legacy), parsed when it is fetched (D21, D40).
// Only the fields the player uses are checked. The top level keeps the others (metadata, breaks): the
// timing editor saves the file back whole (D51).

const seconds = z.number().nonnegative();
const index = z.int().nonnegative();

const wordSchema = z.object({
  text: z.string(),
  start: seconds,
  end: seconds,
  lineIndex: index,
  wordIndex: index,
});

const lineSchema = z.object({
  text: z.string(),
  start: seconds,
  end: seconds,
  wordStartIndex: index,
  wordEndIndex: index,
});

export const syncedLyricsSchema = z
  .looseObject({
    version: z.literal("2.0"),
    words: z.array(wordSchema),
    lines: z.array(lineSchema),
  })
  .refine(
    ({ words, lines }) =>
      lines.every((l) => l.wordStartIndex <= l.wordEndIndex && l.wordEndIndex < words.length),
    { message: "A line points to words that don't exist", path: ["lines"] },
  )
  // The timeline finds the current line by binary search.
  .refine(({ lines }) => lines.every((l, i) => i === 0 || (lines[i - 1]?.start ?? 0) <= l.start), {
    message: "Lines must be sorted by start",
    path: ["lines"],
  });

export type SyncedLyrics = z.infer<typeof syncedLyricsSchema>;
export type LyricWord = SyncedLyrics["words"][number];
export type LyricLine = SyncedLyrics["lines"][number];
