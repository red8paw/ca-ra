import { beforeEach, describe, expect, test } from "vitest";
import { createLyricsRenderer, type LyricsContext, type LyricsOptions } from "./renderer";
import type { SyncedLyrics } from "./synced-lyrics";

// Line 1 follows line 0 closely; line 2 comes after a 6 s pause, so a countdown comes before it.
const lyrics: SyncedLyrics = {
  version: "2.0",
  words: [
    { text: "ab", start: 1, end: 2, lineIndex: 0, wordIndex: 0 },
    { text: "cd", start: 2, end: 3, lineIndex: 0, wordIndex: 1 },
    { text: "ef", start: 5, end: 6, lineIndex: 1, wordIndex: 0 },
    { text: "gh", start: 12, end: 13, lineIndex: 2, wordIndex: 0 },
  ],
  lines: [
    { text: "ab cd", start: 1, end: 3, wordStartIndex: 0, wordEndIndex: 1 },
    { text: "ef", start: 5, end: 6, wordStartIndex: 2, wordEndIndex: 2 },
    { text: "gh", start: 12, end: 13, wordStartIndex: 3, wordEndIndex: 3 },
  ],
};

const colors = { sung: "SUNG", unsung: "UNSUNG" };

type Drawn = { what: string; style: string; x: number; y: number; alpha: number };

/** Records what the renderer draws. Text is 10 px per character. */
const createFakeContext = () => {
  const drawn: Drawn[] = [];
  let measured = 0;
  let path = { x: 0, y: 0 };
  const style = () => (typeof ctx.fillStyle === "string" ? ctx.fillStyle : "GRADIENT");
  const ctx: LyricsContext = {
    canvas: { width: 0, height: 0 },
    font: "",
    fillStyle: "",
    globalAlpha: 1,
    textBaseline: "alphabetic",
    setTransform: () => {},
    clearRect: () => (drawn.length = 0),
    measureText: (text) => {
      measured += 1;
      return { width: text.length * 10 } as TextMetrics;
    },
    fillText: (text, x, y) =>
      drawn.push({ what: text, style: style(), x, y, alpha: ctx.globalAlpha }),
    createLinearGradient: () => ({ addColorStop: () => {} }),
    beginPath: () => {},
    arc: (x, y) => (path = { x, y }),
    fill: () => drawn.push({ what: "dot", style: style(), ...path, alpha: ctx.globalAlpha }),
  };
  return { ctx, drawn, measured: () => measured };
};

describe("createLyricsRenderer", () => {
  let fake: ReturnType<typeof createFakeContext>;

  beforeEach(() => {
    fake = createFakeContext();
  });

  const renderAt = (time: number, source = lyrics, options?: Partial<LyricsOptions>) => {
    const renderer = createLyricsRenderer(fake.ctx, source, {
      colors,
      fontFamily: "sans-serif",
      ...options,
    });
    renderer.resize(500, 400, 2);
    renderer.draw(time);
    return renderer;
  };
  const styles = () => fake.drawn.map((d) => `${d.style} ${d.what}`);
  const find = (what: string) => fake.drawn.find((d) => d.what === what);
  const yAt = (what: string, time: number) => {
    renderAt(time);
    return find(what)?.y;
  };

  test.each([
    [0, ["UNSUNG ab", "UNSUNG cd", "UNSUNG ef"]], // before the first line: nothing sung
    [1.5, ["GRADIENT ab", "UNSUNG cd", "UNSUNG ef"]], // mid-word: the soft edge
    [2.5, ["SUNG ab", "GRADIENT cd", "UNSUNG ef"]],
    [3.5, ["SUNG ab", "SUNG cd", "UNSUNG ef"]], // the line stays sung until the next one
  ])("at %s s the words are drawn %j", (time, expected) => {
    renderAt(time);

    expect(styles().slice(0, 3)).toEqual(expected);
  });

  test("a long pause shows 3 dots that light up one by one", () => {
    renderAt(9); // the pause is 6 → 12 s: dot 1 lit, dot 2 half lit, dot 3 not yet

    const sungDots = fake.drawn.filter((d) => d.what === "dot" && d.style === "SUNG");
    expect(sungDots.map((d) => d.alpha)).toEqual([1, 0.5]);
    expect(fake.drawn.filter((d) => d.what === "dot" && d.style === "UNSUNG")).toHaveLength(3);
  });

  test("the list scrolls up when the next line comes, lower lines a little later", () => {
    renderAt(4.7); // the move to line 1 starts at 5 − 0.25 s
    const ef = find("ef")?.y ?? 0;
    const gh = find("gh")?.y ?? 0;

    renderAt(4.95);
    const efMoved = ef - (find("ef")?.y ?? 0);
    const ghMoved = gh - (find("gh")?.y ?? 0);
    expect(efMoved).toBeGreaterThan(ghMoved);
    expect(ghMoved).toBeGreaterThan(0);

    // Done: line 1 is where line 0 was.
    expect(yAt("ef", 5.7)).toBe(yAt("ab", 0));
  });

  test("lines closer together than a whole move finish moving before the next one starts", () => {
    const word = (text: string, start: number, i: number) =>
      ({ text, start, end: start + 0.3, lineIndex: i, wordIndex: 0 }) as const;
    const line = (text: string, start: number, i: number) =>
      ({ text, start, end: start + 0.3, wordStartIndex: i, wordEndIndex: i }) as const;
    const quick: SyncedLyrics = {
      version: "2.0",
      words: [word("ab", 1, 0), word("cd", 1.3, 1), word("ef", 1.6, 2)],
      lines: [line("ab", 1, 0), line("cd", 1.3, 1), line("ef", 1.6, 2)],
    };

    renderAt(0, quick);
    const first = find("ab")?.y;
    renderAt(1.6 - 0.25 - 0.001, quick); // just before the move to "ef"
    expect(find("cd")?.y).toBeCloseTo(first ?? Number.NaN);
  });

  test("the line before fades out as it leaves, then isn't drawn", () => {
    renderAt(4.95);
    expect(find("ab")?.alpha).toBeGreaterThan(0);
    expect(find("ab")?.alpha).toBeLessThan(1);

    renderAt(5.7);
    expect(find("ab")).toBeUndefined();
  });

  // 500 × 400 px canvas: font 25 px, rows 31.25 px, gaps 20 px, the current item's top at 80 px. At 0 s: "ab" at 80,
  // "ef" at 131.25, the countdown at 182.5, "gh" at 233.75.
  test.each([
    [0, 147, 5], // the middle of "ef"
    [0, 122, 5], // in the half gap above "ef"
    [0, 198, undefined], // the countdown dots
    [0, -1, undefined],
    [9, 147, 12], // later: the countdown is current, so "gh" is where "ef" was
  ])("at %s s, a click at y = %s px is on the line that starts at %s s", (time, y, start) => {
    expect(renderAt(time).lineStartAt(y)).toBe(start);
  });

  test("a click on the faded bottom 10% does nothing, even on a line", () => {
    // 220 px tall: "gh" is drawn at 197.75 px (its half gap from 187.75 px); the cut is at 198 px.
    const renderer = createLyricsRenderer(fake.ctx, lyrics, { colors, fontFamily: "sans-serif" });
    renderer.resize(400, 220, 1);
    renderer.draw(0);

    expect(renderer.lineStartAt(190)).toBe(12);
    expect(renderer.lineStartAt(200)).toBeUndefined();
  });

  test("resize sizes the canvas in device pixels", () => {
    renderAt(0);

    expect(fake.ctx.canvas).toEqual({ width: 1000, height: 800 });
  });

  test("measures text on resize only, not on every frame", () => {
    const renderer = renderAt(0);
    const afterFirstFrame = fake.measured();

    renderer.draw(1.2);
    renderer.draw(4.9);
    renderer.draw(9);

    expect(fake.measured()).toBe(afterFirstFrame);
  });

  test("fontScale sizes the font (D55)", () => {
    renderAt(0, lyrics, { fontScale: 1.5 });

    // 500 px wide: 500 / 20 = 25 px, times 1.5.
    expect(fake.ctx.font).toBe("700 37.5px sans-serif");
  });

  // D76: the smaller of width / 20 and height / 10, at least 20 px.
  test.each([
    { width: 776, height: 480, font: 38.8 }, // the song page on a laptop: the width wins
    { width: 1152, height: 848, font: 57.6 }, // full screen on a TV: the width wins
    { width: 1152, height: 568, font: 56.8 }, // full screen on a laptop: the height wins
    { width: 358, height: 506, font: 20 }, // a phone: never below 20 px
  ])("a $width × $height canvas uses $font px", ({ width, height, font }) => {
    const renderer = renderAt(0);
    renderer.resize(width, height, 1);

    expect(fake.ctx.font).toBe(`700 ${font}px sans-serif`);
  });

  test("centred: lines and the countdown dots are centred in the canvas (D55)", () => {
    renderAt(1.5, lyrics, { align: "center" });
    // "ab cd" is 50 px wide in 500: it starts at 225.
    expect(find("ab")?.x).toBe(225);

    renderAt(9, lyrics, { align: "center" });
    const dots = fake.drawn.filter((d) => d.what === "dot").map((d) => d.x);
    const middle = ((dots.at(0) ?? 0) + (dots.at(-1) ?? 0)) / 2;
    expect(middle).toBeCloseTo(250);
  });

  test("skips the frame when the time hasn't changed", () => {
    const renderer = renderAt(1.5);
    fake.drawn.length = 0;

    renderer.draw(1.5);

    expect(fake.drawn).toEqual([]);
  });
});
