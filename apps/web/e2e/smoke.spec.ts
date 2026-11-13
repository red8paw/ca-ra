import { expect, test } from "@playwright/test";

test("the home page lists the songs", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("ca-ra");
  await expect(page.getByText("Ngã Tư Không Đèn")).toBeVisible();
});
