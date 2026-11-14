import { expect, test } from "vitest";
import { parseApiEnv } from "./api";

const supabase = {
  VITE_SUPABASE_URL: "https://example.supabase.co",
  VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x",
};

test.each([
  ["dev without VITE_API", {}, true, "fake"],
  ["a build with fake", { VITE_API: "fake" }, false, "fake"],
  ["a build with supabase", { VITE_API: "supabase", ...supabase }, false, "supabase"],
])("%s → %s", (_, env, dev, api) => {
  expect(parseApiEnv(env, dev).VITE_API).toBe(api);
});

test.each([
  ["a build without VITE_API", {}],
  ["a typo", { VITE_API: "Supabase", ...supabase }],
  ["supabase without its keys", { VITE_API: "supabase" }],
])("%s fails at startup", (_, env) => {
  expect(() => parseApiEnv(env, false)).toThrow();
});
