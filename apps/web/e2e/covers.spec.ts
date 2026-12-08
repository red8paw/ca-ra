import { expect, test } from "@playwright/test";

// D50: thumbnails come from YouTube. Tests serve a local image instead, so CI never depends on it.
const image = new URL("fixtures/thumbnail.jpg", import.meta.url).pathname;

test("thumbnails load without a referrer; the first rows first, the rest lazily", async ({
  page,
}) => {
  const referrers: (string | undefined)[] = [];
  await page.route("https://i.ytimg.com/**", async (route) => {
    referrers.push((await route.request().headerValue("referer")) ?? undefined);
    await route.fulfill({ path: image });
  });
  await page.goto("/");

  const images = page.getByRole("list").first().locator("img");
  await expect(images.first()).toHaveAttribute("data-loaded", "true");
  // About 256 px wide at 1x: srcset picks the 320w file, not the 480w one.
  expect(await images.first().evaluate((img: HTMLImageElement) => img.currentSrc)).toMatch(
    /\/mqdefault\.jpg$/,
  );
  await expect(images.first()).toHaveAttribute("fetchpriority", "high");
  // The first row (4 cards at 1280 px) loads at once, the next lazily.
  await expect(images.nth(3)).toHaveAttribute("loading", "eager");
  await expect(images.nth(4)).toHaveAttribute("loading", "lazy");
  expect(referrers.length).toBeGreaterThan(0);
  expect(referrers.every((referrer) => referrer === undefined)).toBe(true);
});

test("a removed video leaves an empty box, the same size", async ({ page }) => {
  await page.route("https://i.ytimg.com/**", (route) => route.fulfill({ status: 404 }));
  await page.goto("/");

  const firstRow = page.getByRole("list").first().getByRole("link").first();
  await expect(firstRow.locator("img")).toHaveCount(0);
  const box = await firstRow.locator("span").first().boundingBox();
  expect(box && Math.round((box.width / box.height) * 9)).toBe(16);
});

test("images that load late don't move the page: CLS stays under 0.1", async ({ page }) => {
  await page.addInitScript(() => {
    const shifts: number[] = [];
    Object.assign(window, { shifts });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) shifts.push(Reflect.get(entry, "value") as number);
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.route("https://i.ytimg.com/**", async (route) => {
    // Late on purpose: the list is on screen before the images arrive.
    await new Promise((resolve) => setTimeout(resolve, 300));
    await route.fulfill({ path: image });
  });
  await page.goto("/");
  await expect(page.getByRole("list").first().locator("img[data-loaded]").first()).toBeVisible();

  const cls = await page.evaluate(() =>
    (Reflect.get(window, "shifts") as number[]).reduce((sum, value) => sum + value, 0),
  );
  expect(cls).toBeLessThan(0.1);
});
