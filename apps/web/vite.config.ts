import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// https://vite.dev/config/
export default defineConfig({
  // The router plugin must come before react() (D38).
  plugins: [tanstackRouter({ target: "react", autoCodeSplitting: true }), react(), tailwindcss()],
  // One .env at the repo root. Only VITE_* reaches the browser, so SUPABASE_SECRET_KEY never does.
  envDir: "../..",
  test: {
    // D39: a test file without vi.mock gets the real api.ts; it must never call Supabase.
    env: { VITE_API: "fake" },
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./src/test/setup.ts"],
    // D39: tests spy on the mocked `api`; undo the spies after each test.
    restoreMocks: true,
  },
});
