import { defineConfig, devices } from "@playwright/test";

const isCI = !!process.env.CI;

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  reporter: isCI ? "github" : "list",
  use: {
    baseURL: "http://localhost:4173",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // Test the production build, not the dev server.
  webServer: {
    command: "pnpm build && pnpm preview --port 4173 --strictPort",
    // D45: E2E runs on the fake, even when .env says supabase (an existing env var beats .env).
    env: { VITE_API: "fake" },
    url: "http://localhost:4173",
    // Never reuse a server we didn't start: it could be a Supabase build (D45).
    reuseExistingServer: false,
  },
});
