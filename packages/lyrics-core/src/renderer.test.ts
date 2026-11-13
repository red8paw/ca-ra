import { beforeEach, describe, expect, test } from "vitest";
import { createLyricsRenderer, type LyricsContext } from "./renderer";
import type { SyncedLyrics } from "./synced-lyrics";

const lyrics: SyncedLyrics = {
  version: "2.0",
  words: [
    { text: "ab", start: 1, end: 2, lineIndex: 0, wordIndex: 0 },
    { text: "cd", start: 2, end: 3, lineIndex: 0, wordIndex: 1 },
    { text: "ef", start: 5, end: 6, lineIndex: 1, wordIndex: 0 },
  ],
  lines: [
    { text: "ab cd", start: 1, end: 3, wordStartIndex: 0, wordEndIndex: 1 },
    { text: "ef", start: 5, end: 6, wordStartIndex: 2, wordEndIndex: 2 },
  ],
};

const colors = { sung: "SUNG", unsung: "UNSUNG", next: "NEXT" };

/** Records what the renderer draws. Text is 10 px per character. */
const createFakeContext = () => {
  const calls: string[] = [];
  let measured = 0;
  const ctx: LyricsContext = {
    canvas: { width: 0, height: 0 },
    font: "",
    fillStyle: "",
    textBaseline: "alphabetic",
    setTransform: () => {},
    clearRect: () => calls.push("clear"),
    measureText: (text) => {
      measured += 1;
      return { width: text.length * 10 } as TextMetrics;
    },
    fillText: (text) =>
      calls.push(`${typeof ctx.fillStyle === "string" ? ctx.fillStyle : "?"} ${text}`),
    save: () => {},
    restore: () => {},
    beginPath: () => {},
    rect: (_x, _y, width) => calls.push(`clip ${width}`),
    clip: () => {},
  };
  return { ctx, calls, measured: () => measured };
};

describe("createLyricsRenderer", () => {
  let fake: ReturnType<typeof createFakeContext>;

  beforeEach(() => {
    fake = createFakeContext();
  });

  const renderAt = (time: number) => {
    const renderer = createLyricsRenderer(fake.ctx, lyrics, { colors, fontFamily: "sans-serif" });
    renderer.resize(400, 200, 2);
    renderer.draw(time);
    return renderer;
  };

  test("before the first line: shows lines 0 and 1, nothing sung", () => {
    renderAt(0);

    expect(fake.calls).toEqual(["clear", "UNSUNG ab", "UNSUNG cd", "NEXT ef"]);
  });

  test("mid-word: the word is wiped up to its progress", () => {
    renderAt(1.5); // "ab" is half sung: half of 20 px

    expect(fake.calls).toEqual([
      "clear",
      "UNSUNG ab",
      "clip 10",
      "SUNG ab",
      "UNSUNG cd",
      "NEXT ef",
    ]);
  });

  test("a sung word is drawn sung, without a clip", () => {
    renderAt(2.5);

    expect(fake.calls).toEqual(["clear", "SUNG ab", "UNSUNG cd", "clip 10", "SUNG cd", "NEXT ef"]);
  });

  test("the last line has no next line", () => {
    renderAt(5.5);

    expect(fake.calls).toEqual(["clear", "UNSUNG ef", "clip 10", "SUNG ef"]);
  });

  test("resize sizes the canvas in device pixels", () => {
    renderAt(0);

    expect(fake.ctx.canvas).toEqual({ width: 800, height: 400 });
  });

  test("measures text on resize only, not on every frame", () => {
    const renderer = renderAt(0);
    const afterFirstFrame = fake.measured();

    renderer.draw(1.2);
    renderer.draw(1.4);
    renderer.draw(5.5);

    expect(fake.measured()).toBe(afterFirstFrame);
  });

  test("skips the frame when the time hasn't changed", () => {
    const renderer = renderAt(1.5);
    fake.calls.length = 0;

    renderer.draw(1.5);

    expect(fake.calls).toEqual([]);
  });
});
