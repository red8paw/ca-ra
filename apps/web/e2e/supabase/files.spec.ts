import { e2eSongs } from "@ca-ra/backend-api/e2e";
import { expect, test } from "@playwright/test";
import { z } from "zod";
import { userState } from "./states";

test.use({ storageState: userState, trace: "retain-on-failure" });

const signedSchema = z.object({ urls: z.record(z.string(), z.url()) });

// D81: the real Pages Function (wrangler pages dev), the real RLS and the R2 key. The files don't exist
// (R2 answers 404): this checks the links and that connect-src lets the browser reach R2, not the playing.
// media-src lists the same R2 host but stays unchecked: the player shows <audio> only after the lyrics load.
test("the player gets signed R2 links from the files Function, and connect-src allows R2", async ({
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
  // A CSP block would mean no response at all: this times out.
  await lyrics;
  expect(await page.evaluate(() => Reflect.get(window, "violations"))).toEqual([]);
});
