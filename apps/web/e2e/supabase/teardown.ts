import { parseTestEnv, tearDownE2e } from "@ca-ra/supabase-api/e2e";
import { test as teardown } from "@playwright/test";

teardown("delete the songs and the request", async () => {
  const env = parseTestEnv(process.env);
  if (env) await tearDownE2e(env);
});
