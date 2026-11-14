import { expect, test } from "vitest";
import { parseApiEnv } from "./api";

const supabase = {
  VITE_SUPABASE_URL: "https://example.supabase.co",
  VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x",
};

test.each([
  ["dev without VITE_API", "fake", {}, true],
  ["a build with fake", "fake", { VITE_API: "fake" }, false],
  ["a build with supabase", "supabase", { VITE_API: "supabase", ...supabase }, false],
])("%s → %s", (_, api, env, dev) => {
  expect(parseApiEnv(env, dev).VITE_API).toBe(api);
});

test.each([
  ["no role", "admin", {}],
  ["user", "user", { VITE_FAKE_ROLE: "user" }],
])("the fake with %s signs in as %s (D47)", (_, role, env) => {
  expect(parseApiEnv({ VITE_API: "fake", ...env }, false)).toMatchObject({ VITE_FAKE_ROLE: role });
});

test.each([
  ["a build without VITE_API", {}],
  ["a typo", { VITE_API: "Supabase", ...supabase }],
  ["supabase without its keys", { VITE_API: "supabase" }],
  ["a typo in the fake role", { VITE_API: "fake", VITE_FAKE_ROLE: "admn" }],
])("%s fails at startup", (_, env) => {
  expect(() => parseApiEnv(env, false)).toThrow();
});
