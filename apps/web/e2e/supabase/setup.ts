import { parseTestEnv, setUpE2e } from "@ca-ra/supabase-api/e2e";
import { test as setup } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { adminState, userState } from "./states";

// Playwright starts each test with one of these storages, so the browser is signed in without Google.
setup("insert the songs and sign the user and the admin in", async ({ baseURL }) => {
  const env = parseTestEnv(process.env);
  if (!env || !baseURL) throw new Error("The supabase project needs the keys and a baseURL");
  const storages = await setUpE2e(env);
  // The folder is git-ignored, so a fresh checkout (CI) doesn't have it.
  await mkdir(dirname(userState), { recursive: true });
  for (const [path, storage] of [
    [userState, storages.user],
    [adminState, storages.admin],
  ] as const) {
    const localStorage = Object.entries(storage).map(([name, value]) => ({ name, value }));
    await writeFile(
      path,
      JSON.stringify({ cookies: [], origins: [{ origin: baseURL, localStorage }] }),
    );
  }
});
