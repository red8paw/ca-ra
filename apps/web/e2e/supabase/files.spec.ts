import { e2eSongs } from "@ca-ra/backend-api/e2e";
import { expect, test } from "@playwright/test";
import { z } from "zod";
import { userState } from "./states";

test.use({ storageState: userState, trace: "retain-on-failure" });

const signedSchema = z.object({ urls: z.record(z.string(), z.url()) });

// D81: the real Pages Function (wrangler pages dev), the real RLS and the R2 key. The files don't exist:
// this checks the links, not the playing.
test("the player gets signed R2 links from the files Function", async ({ page }) => {
  const signed = page.waitForResponse("**/api/files/sign");
  await page.goto(`/songs/${e2eSongs.published.id}`);
  const response = await signed;

  expect(response.status()).toBe(200);
  const { urls } = signedSchema.parse(await response.json());
  const { original_audio_path, instrumental_path, synced_lyrics_path } = e2eSongs.published;
  expect(Object.keys(urls).toSorted()).toEqual(
    [original_audio_path, instrumental_path, synced_lyrics_path].toSorted(),
  );
  for (const url of Object.values(urls)) {
    expect(url).toMatch(/^https:\/\/\w+\.r2\.cloudflarestorage\.com\/.+X-Amz-Signature=/);
  }
});
