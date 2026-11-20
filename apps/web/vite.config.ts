import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import { defineConfig } from "vitest/config";

// The headers Cloudflare Pages sends (public/_headers, D24), for `vite preview`: E2E runs under the
// real CSP. Not for `vite dev`: its React refresh needs an inline script.
const pagesHeaders = Object.fromEntries(
  readFileSync(new URL("public/_headers", import.meta.url), "utf8")
    .split("\n")
    .filter((line) => line.startsWith("  "))
    .map((line) => {
      const colon = line.indexOf(":");
      return [line.slice(0, colon).trim(), line.slice(colon + 1).trim()];
    }),
);

// https://vite.dev/config/
export default defineConfig({
  // The router plugin must come before react() (D38).
  plugins: [tanstackRouter({ target: "react", autoCodeSplitting: true }), react(), tailwindcss()],
  // One .env at the repo root. Only VITE_* reaches the browser, so SUPABASE_SECRET_KEY never does.
  envDir: "../..",
  preview: { headers: pagesHeaders },
  test: {
    // D39: a test file without vi.mock gets the real api.ts; it must never call Supabase.
    env: { VITE_API: "fake" },
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./src/test/setup.ts"],
    // D39: tests spy on the mocked `api`; undo the spies after each test.
    // INTERVIEW: every vi.spyOn is removed after each test, so tests share the fake without depending on order.
    restoreMocks: true,
  },
});
