import { parseTestEnv, setUpE2e } from "@ca-ra/supabase-api/e2e";
import { test as setup } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { userState } from "./user-state";

// Playwright starts each test with this storage, so the browser is signed in without Google.
setup("insert the songs and sign the user in", async ({ baseURL }) => {
  const env = parseTestEnv(process.env);
  if (!env || !baseURL) throw new Error("The supabase project needs the keys and a baseURL");
  const localStorage = Object.entries(await setUpE2e(env)).map(([name, value]) => ({
    name,
    value,
  }));
  // The folder is git-ignored, so a fresh checkout (CI) doesn't have it.
  await mkdir(dirname(userState), { recursive: true });
  await writeFile(
    userState,
    JSON.stringify({ cookies: [], origins: [{ origin: baseURL, localStorage }] }),
  );
});
