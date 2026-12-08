import { expect, test } from "@playwright/test";

// D50: square album covers. The fake draws them (data: SVG), so these check the layout, not the files.

test("covers: the first row loads first, the rest lazily; each box is square", async ({ page }) => {
  await page.goto("/");

  const images = page.getByRole("list").first().locator("img");
  await expect(images.first()).toHaveAttribute("data-loaded", "true");
  await expect(images.first()).toHaveAttribute("fetchpriority", "high");
  // The first row (4 cards at 1280 px) loads at once, the next lazily.
  await expect(images.nth(3)).toHaveAttribute("loading", "eager");
  await expect(images.nth(4)).toHaveAttribute("loading", "lazy");
  const box = await images.first().boundingBox();
  expect(box && Math.round(box.width)).toBe(box && Math.round(box.height));
});

test("the list doesn't move while covers load: CLS stays under 0.1", async ({ page }) => {
  await page.addInitScript(() => {
    const shifts: number[] = [];
    Object.assign(window, { shifts });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) shifts.push(Reflect.get(entry, "value") as number);
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto("/");
  await expect(page.getByRole("list").first().locator("img[data-loaded]").first()).toBeVisible();

  const cls = await page.evaluate(() =>
    (Reflect.get(window, "shifts") as number[]).reduce((sum, value) => sum + value, 0),
  );
  expect(cls).toBeLessThan(0.1);
});
