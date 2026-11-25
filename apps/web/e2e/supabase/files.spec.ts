import { e2eSongs } from "@ca-ra/backend-api/e2e";
import { expect, test } from "@playwright/test";
import { z } from "zod";
import { userState } from "./states";

test.use({ storageState: userState, trace: "retain-on-failure" });

const signedSchema = z.object({ urls: z.record(z.string(), z.url()) });

// D81: the real Pages Function (wrangler pages dev), the real RLS and the R2 key. The files don't exist
// (R2 answers 404): this checks the links and that the CSP lets the browser reach R2, not the playing.
test("the player gets signed R2 links from the files Function, and the CSP allows them", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const violations: string[] = [];
    Object.assign(window, { violations });
    document.addEventListener("securitypolicyviolation", (event) =>
      violations.push(`${event.violatedDirective} ${event.blockedURI}`),
    );
  });
  const signed = page.waitForResponse("**/api/files/sign");
  const lyrics = page.waitForResponse(
    (r) => r.url().includes(".r2.cloudflarestorage.com/") && r.url().includes("/karaoke.json"),
  );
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
  // The lyrics fetch reached R2 (connect-src). Playwright doesn't see <audio> requests: the player's
  // error after R2's 404 shows the audio got there too (media-src); a CSP block would add a violation.
  await lyrics;
  // The app retries the lyrics a few times before it shows the error.
  await expect(page.getByRole("alert")).toBeVisible({ timeout: 20_000 });
  expect(await page.evaluate(() => Reflect.get(window, "violations"))).toEqual([]);
});
