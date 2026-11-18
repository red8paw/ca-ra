import { expect, test } from "@playwright/test";

test("the home page lists the songs", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Cà Ra - Songs");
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

  // The global ring is a dashed ink outline (D66), not hidden by the chip's own styles.
  expect(await all.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("dashed");
  expect(await all.evaluate((el) => getComputedStyle(el).outlineColor)).not.toMatch(
    /rgba\(0, 0, 0, 0\)|transparent/,
  );
});

test("the first Tab offers to skip the header (WCAG 2.4.1)", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Cà Ra" })).toBeVisible();

  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  const entries = await page.evaluate(() => history.length);
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");

  await expect(page.getByRole("combobox", { name: "Search songs" })).toBeFocused();
  expect(await page.evaluate(() => history.length)).toBe(entries); // no extra Back press
});

test("sign out from the Account menu: the menu closes and the sign-in page shows", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Account" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();

  await expect(page.getByRole("button", { name: "Sign in with Google" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeHidden();
  // Signed out, the language and theme stay in the header.
  await expect(page.getByRole("group", { name: "Language" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Theme: System" })).toBeVisible();
});
