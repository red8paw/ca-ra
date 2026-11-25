import { parseTestEnv } from "@ca-ra/backend-api/e2e";
import { defineConfig, devices } from "@playwright/test";

const isCI = !!process.env.CI;

// Locally the keys come from the repo's .env; CI passes them as env vars.
try {
  process.loadEnvFile(new URL("../../.env", import.meta.url));
} catch {
  // No .env: only the fake project runs.
}
// D45: the auth specs run on the real project, only when the keys are there (not in a fork's PR).
const supabaseEnv = parseTestEnv(process.env);
const withSupabase = supabaseEnv !== undefined;

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  reporter: isCI ? "github" : "list",
  use: { trace: "on-first-retry" },
  projects: [
    {
      name: "chromium",
      testIgnore: /supabase\//,
      use: { ...devices["Desktop Chrome"], baseURL: "http://localhost:4173" },
    },
    ...(withSupabase
      ? [
          {
            name: "supabase-setup",
            testMatch: /supabase\/setup\.ts/,
            teardown: "supabase-teardown",
            use: { baseURL: "http://localhost:4175" },
          },
          { name: "supabase-teardown", testMatch: /supabase\/teardown\.ts/ },
          {
            name: "supabase",
            testMatch: /supabase\/.*\.spec\.ts/,
            dependencies: ["supabase-setup"],
            use: { ...devices["Desktop Chrome"], baseURL: "http://localhost:4175" },
          },
        ]
      : []),
  ],
  // INTERVIEW: prod build = what users get: real CSP headers (dev needs inline/eval), minified code, dynamic imports and tree-shaking.
  // Test the production builds, not the dev server.
  webServer: [
    {
      command: "pnpm build && pnpm preview --port 4173 --strictPort",
      // D45: these specs run on the fake, even when .env says supabase (an env var beats .env).
      // D47: as a user; the admin flow runs on the real project.
      env: { VITE_API: "fake", VITE_FAKE_ROLE: "user" },
      url: "http://localhost:4173",
      // Never reuse a server we didn't start: it could be another build (D45).
      reuseExistingServer: false,
    },
    ...(supabaseEnv
      ? [
          {
            // Its own folder: the two builds run at the same time. Served like the live site (D81): the
            // Pages Functions sign the song links, and public/_headers sets the CSP.
            command:
              "vite build --outDir dist-supabase --emptyOutDir && wrangler pages dev dist-supabase --port 4175",
            env: {
              VITE_API: "supabase",
              // The Functions read their variables from this process: these two, and R2_* as they are.
              CLOUDFLARE_INCLUDE_PROCESS_ENV: "true",
              SUPABASE_URL: supabaseEnv.VITE_SUPABASE_URL,
              SUPABASE_PUBLISHABLE_KEY: supabaseEnv.VITE_SUPABASE_PUBLISHABLE_KEY,
            },
            url: "http://localhost:4175",
            reuseExistingServer: false,
          },
        ]
      : []),
  ],
});
