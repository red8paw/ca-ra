import { expect, test, type Page } from "@playwright/test";

const bodyColor = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);

test.describe("with a light system theme", () => {
  test.use({ colorScheme: "light" });

  test("follows the system, then keeps a picked theme after a reload", async ({ page }) => {
    await page.goto("/");
    const light = await bodyColor(page);

    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("combobox", { name: "Theme" }).selectOption("dark");
    expect(await bodyColor(page)).not.toBe(light);

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.getByRole("button", { name: "Settings" }).click();
    await expect(page.getByRole("combobox", { name: "Theme" })).toHaveValue("dark");
  });

  test("the player is dark (D52, D54), from the first paint of a direct link; home is light again", async ({
    page,
  }) => {
    await page.goto("/");
    const light = await bodyColor(page);
    await page.getByRole("link", { name: /Ngã Tư Không Đèn/ }).click();
    await expect(page.getByRole("heading", { name: "Ngã Tư Không Đèn" })).toBeVisible();
    expect(await bodyColor(page)).not.toBe(light);

    // theme.js marks <html> before the app runs: check the page as the HTML arrives, scripts and all.
    await page.goto(page.url(), { waitUntil: "commit" });
    await page.waitForFunction(() => document.body !== null);
    expect(await page.evaluate(() => "alwaysDark" in document.documentElement.dataset)).toBe(true);

    await page.getByRole("link", { name: "ca-ra" }).click();
    await expect(page.getByRole("heading", { name: "What do you want to sing?" })).toBeVisible();
    expect(await bodyColor(page)).toBe(light);
  });

  test('an unknown song link shows its "not found" page in the theme, not dark', async ({
    page,
  }) => {
    await page.goto("/");
    const light = await bodyColor(page);

    await page.goto("/songs/00000000-0000-4000-8000-000000000000");
    await expect(page.getByText("This song does not exist.")).toBeVisible();

    expect(await bodyColor(page)).toBe(light);
  });
});
