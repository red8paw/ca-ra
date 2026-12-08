import { defineConfig } from "vitest/config";

export default defineConfig({
  // Contract tests read the Supabase and S3 keys from the repo's .env; CI passes them as env vars.
  envDir: "../..",
  envPrefix: ["VITE_SUPABASE_", "SUPABASE_", "S3_"],
  // The Supabase side of the contract tests goes over the network.
  test: { testTimeout: 15_000, hookTimeout: 30_000 },
});
