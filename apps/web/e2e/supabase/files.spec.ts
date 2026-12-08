import { e2eSongs } from "@ca-ra/backend-api/e2e";
import { expect, test } from "@playwright/test";
import { z } from "zod";
import { userState } from "./states";

test.use({ storageState: userState, trace: "retain-on-failure" });

const signedSchema = z.object({ urls: z.record(z.string(), z.url()) });

// D81: the real Pages Function (wrangler pages dev), the real RLS and the NAS. The test files aren't real
// audio (test-files.ts): this checks the links and that the CSP lets the browser reach the NAS, not the playing.
// media-src lists the same host but stays unchecked: the player shows <audio> only after the lyrics load.
test("the player gets signed NAS links from the files Function, and the CSP allows the NAS", async ({
  page,
}) => {
  const endpoint = process.env.S3_ENDPOINT;
  if (!endpoint) throw new Error("No S3_ENDPOINT");
  await page.addInitScript(() => {
    const violations: string[] = [];
    Object.assign(window, { violations });
    document.addEventListener("securitypolicyviolation", (event) =>
      violations.push(`${event.violatedDirective} ${event.blockedURI}`),
    );
  });
  const signed = page.waitForResponse(
    async (r) => r.url().endsWith("/api/files/sign") && (await r.text()).includes("karaoke.json"),
  );
  const lyrics = page.waitForResponse(
    (r) => r.url().startsWith(endpoint) && r.url().includes("/karaoke.json"),
  );
  const cover = page.waitForResponse(
    (r) => r.url().startsWith(endpoint) && r.url().includes("/cover.jpg"),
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
    expect(url.startsWith(`${endpoint.replace(/\/$/, "")}/`)).toBe(true);
    expect(url).toContain("X-Amz-Signature=");
  }
  // A CSP block would mean no response at all: these time out.
  expect((await lyrics).status()).toBe(200);
  expect((await cover).status()).toBe(200);
  expect(await page.evaluate(() => Reflect.get(window, "violations"))).toEqual([]);
});
