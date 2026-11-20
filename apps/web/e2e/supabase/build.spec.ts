import { expect, test } from "@playwright/test";
import { readdirSync, readFileSync } from "node:fs";

// The production build has no fake code at all (api.ts): the fake signs in as admin by default (D47).
// It reads the build this project serves (playwright.config.ts builds it into dist-supabase).
// INTERVIEW: only a real build shows the bundler left the fake out (dynamic import in api.ts).
test("the Supabase build has no fake Api", () => {
  const assets = new URL("../../dist-supabase/assets/", import.meta.url);
  const scripts = readdirSync(assets).filter((file) => file.endsWith(".js"));

  // The right folder: the Supabase Api is there.
  expect(scripts.some((file) => file.startsWith("supabase-api-"))).toBe(true);
  expect(scripts.filter((file) => file.startsWith("fake-api-"))).toEqual([]);
  for (const file of scripts)
    expect(readFileSync(new URL(file, assets), "utf8"), file).not.toContain("createFakeApi");
});
