import { expect, test } from "@playwright/test";

// D60: the home list is virtualized. These need a real browser: jsdom has no layout.
const songs = 9 + 5000;

test("5000 songs: only the songs near the screen are in the DOM, and the end is reachable", async ({
  page,
}) => {
  await page.goto("/?songs=5000");
  const items = page.locator("main li[aria-posinset]");
  await expect(items.first()).toHaveAttribute("aria-setsize", String(songs));
  expect(await items.count()).toBeLessThan(100);

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

  await expect(page.locator(`main li[aria-posinset='${songs}']`)).toBeInViewport();
  expect(await items.count()).toBeLessThan(100);
});

test("Tab moves from song to song past the first screen", async ({ page }) => {
  await page.goto("/?songs=200");
  await page.getByRole("button", { name: "List" }).click();
  await page.locator("main li[aria-posinset='1'] a").focus();

  for (let place = 2; place <= 30; place++) {
    // New rows come with the scroll event, a frame later. A held key repeats about every 33 ms, slower than
    // that; Playwright isn't.
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    await page.keyboard.press("Tab");
    await expect(page.locator(`main li[aria-posinset='${place}'] a`)).toBeFocused();
  }
});

test("Back from the player comes back to the same song in the list", async ({ page }) => {
  await page.goto("/?songs=2000");
  await page.locator("main li[aria-posinset='1']").waitFor();
  await page.evaluate(() => window.scrollTo(0, 30_000));
  // The song at the top left of the screen.
  const songAt = () =>
    page.evaluate(() => document.elementFromPoint(150, 150)?.closest("li")?.ariaPosInSet);
  await expect.poll(songAt).toBeDefined();
  const before = await songAt();

  // Click it where it is: locator.click() would scroll first.
  const box = await page.locator(`main li[aria-posinset='${before}'] a`).boundingBox();
  if (!box) throw new Error("The song is not on screen");
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForURL(/\/songs\//);
  await page.goBack();

  await expect.poll(songAt).toBe(before);
});
