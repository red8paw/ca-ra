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

test("Back from the player, after a long song, comes back to the same song in the list", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/?songs=2000");
  await page.locator("main li[aria-posinset='1']").waitFor();
  await page.evaluate(() => window.scrollTo(0, 30_000));
  // The first song down the screen's left side (a fixed point can fall in the gap between two rows).
  const songAt = () =>
    page.evaluate(() => {
      for (let y = 150; y < 500; y += 10) {
        const place = document.elementFromPoint(150, y)?.closest("li")?.ariaPosInSet;
        if (place) return place;
      }
      return undefined;
    });
  await expect.poll(songAt).toBeDefined();
  const before = await songAt();

  // Click it where it is: locator.click() would scroll first.
  const box = await page.locator(`main li[aria-posinset='${before}'] a`).boundingBox();
  if (!box) throw new Error("The song is not on screen");
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForURL(/\/songs\//);
  // Sing for 6 minutes: longer than the 5 minutes TanStack Query keeps data nobody reads. Wait for the list to
  // leave first, or its timer starts after the jump.
  await expect(page.locator("main li[aria-posinset]")).toHaveCount(0);
  await page.clock.runFor("06:00");
  await page.goBack();

  await expect.poll(songAt).toBe(before);
});

// The favourites shelf's sm and lg breakpoints: its cards are as wide as a row's.
for (const [width, columns] of [
  [639, 2],
  [640, 3],
  [1023, 3],
  [1024, 4],
] as const) {
  test(`${width} px wide: ${columns} songs in a row`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const first = page.locator("main li[aria-posinset='1']");
    const top = (await first.boundingBox())?.y;

    const tops = await page
      .locator("main li[aria-posinset]")
      .evaluateAll((items) => items.map((item) => item.getBoundingClientRect().y));

    expect(tops.filter((y) => y === top)).toHaveLength(columns);
  });
}
