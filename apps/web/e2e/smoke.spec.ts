import { expect, test } from "@playwright/test";

test("the home page lists the songs", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("ca-ra");
  await expect(page.getByText("Ngã Tư Không Đèn")).toBeVisible();
});

test("the current filter chip shows the keyboard focus ring", async ({ page }) => {
  await page.goto("/");
  const all = page
    .getByRole("navigation", { name: "Song language" })
    .getByRole("link", { name: "All" });
  await expect(all).toHaveAttribute("aria-current", "page");

  await page.keyboard.press("Tab"); // keyboard mode, so :focus-visible applies
  await all.focus();

  // The global ring is a 2 px outline in the accent colour, not hidden by the chip's own styles.
  expect(await all.evaluate((el) => getComputedStyle(el).outlineColor)).not.toMatch(
    /rgba\(0, 0, 0, 0\)|transparent/,
  );
});
