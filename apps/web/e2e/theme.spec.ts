import { expect, test, type Page } from "@playwright/test";

const bodyColor = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);

/** The lyrics canvas's ink: its most opaque pixel is lighter or darker than the paper. An unresolved light-dark()
 * token would draw in the default black, also in dark (D54). */
const lyricsInk = (page: Page) =>
  page.getByLabel("Synced lyrics").evaluate((c: HTMLCanvasElement) => {
    const paper = getComputedStyle(document.body).backgroundColor.match(/\d+/g)?.map(Number) ?? [];
    const paperBrightness = paper.slice(0, 3).reduce((sum, v) => sum + v, 0) / 3;
    const pixels = c.getContext("2d")?.getImageData(0, 0, c.width, c.height).data ?? [];
    let best = 0;
    let brightness = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const [r = 0, g = 0, b = 0, a = 0] = pixels.slice(i, i + 4);
      if (a > best) [best, brightness] = [a, (r + g + b) / 3];
    }
    if (best === 0) return "none";
    return brightness > paperBrightness ? "light" : "dark";
  });

test.describe("with a light system theme", () => {
  test.use({ colorScheme: "light" });

  test("follows the system, then keeps a picked theme after a reload", async ({ page }) => {
    await page.goto("/");
    const light = await bodyColor(page);

    // System → Light → Dark.
    await page.getByRole("button", { name: "Theme: System" }).click();
    await page.getByRole("button", { name: "Theme: Light" }).click();
    expect(await bodyColor(page)).not.toBe(light);

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.getByRole("button", { name: "Theme: Dark" })).toBeVisible();
  });

  test("the player follows the theme (D70), and its lyrics change colour with it", async ({
    page,
  }) => {
    await page.goto("/");
    const light = await bodyColor(page);
    await page.getByRole("link", { name: /Ngã Tư Không Đèn/ }).click();
    await expect(page.getByRole("heading", { name: "Ngã Tư Không Đèn" })).toBeVisible();
    expect(await bodyColor(page)).toBe(light);
    await expect.poll(() => lyricsInk(page)).toBe("dark");

    // System → Light → Dark, while the song is open.
    await page.getByRole("button", { name: "Theme: System" }).click();
    await page.getByRole("button", { name: "Theme: Light" }).click();
    expect(await bodyColor(page)).not.toBe(light);
    await expect.poll(() => lyricsInk(page)).toBe("light");
  });
});
