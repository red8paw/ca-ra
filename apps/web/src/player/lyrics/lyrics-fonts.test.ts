import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { useLyricsFontFamily, type LyricsFont } from "./lyrics-fonts";

// jsdom has no document.fonts: each load waits until the test settles it.
const pending = new Map<string, { resolve: () => void; reject: () => void }>();
Object.defineProperty(document, "fonts", {
  configurable: true,
  value: {
    load: (font: string) =>
      new Promise<void>((resolve, reject) => {
        const name = ["Nunito", "Lexend", "League Spartan"].find((n) => font.includes(n)) ?? font;
        pending.set(name, { resolve, reject });
      }),
  },
});
afterEach(() => pending.clear());

const settle = async (font: string, how: "resolve" | "reject") => {
  await vi.waitFor(() => expect(pending.has(font)).toBe(true));
  await act(async () => pending.get(font)?.[how]());
};

test("the page font until the picked one loads; a font picked earlier but loaded later loses", async () => {
  const { result, rerender } = renderHook(({ font }) => useLyricsFontFamily(font, "ơ"), {
    initialProps: { font: "nunito" as LyricsFont },
  });
  expect(result.current).toBe("");

  rerender({ font: "lexend" });
  await settle("Lexend", "resolve");
  await settle("Nunito", "resolve");

  expect(result.current).toBe('"Lexend Variable"');
});

test("a font that fails to load falls back to the page font", async () => {
  const { result, rerender } = renderHook(({ font }) => useLyricsFontFamily(font, "ơ"), {
    initialProps: { font: "lexend" as LyricsFont },
  });
  await settle("Lexend", "resolve");
  expect(result.current).toBe('"Lexend Variable"');

  rerender({ font: "nunito" });
  await settle("Nunito", "reject");

  expect(result.current).toBe("");
});

test("Default is League Spartan, once its files are loaded (D70)", async () => {
  const { result } = renderHook(() => useLyricsFontFamily("system", "ơ"));
  expect(result.current).toBe("");

  await settle("League Spartan", "resolve");

  expect(result.current).toBe('"League Spartan Variable"');
});
