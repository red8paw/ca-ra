import { expect, test } from "@playwright/test";

test("the chosen language stays after a reload", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: /Tiếng Việt/ }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");

  await page.reload();
  await expect(page.getByRole("button", { name: /Tiếng Việt/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test.describe("with a Vietnamese browser", () => {
  test.use({ locale: "vi-VN" });

  test("the UI starts in Vietnamese", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("group", { name: "Ngôn ngữ" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Tiếng Việt/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});

test.describe("on a 320 px phone", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("the header fits in both languages: one row, no sideways scroll", async ({ page }) => {
    await page.goto("/");
    for (const language of [/English/, /Tiếng Việt/]) {
      await page.getByRole("button", { name: language }).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        320,
      );
      // One row: the logo and the account button sit at the same height.
      const logo = await page.getByRole("link", { name: "Cà Ra" }).boundingBox();
      const account = await page.getByRole("button", { name: /Account|Tài khoản/ }).boundingBox();
      expect(Math.abs((logo?.y ?? 0) - (account?.y ?? 100))).toBeLessThan(4);
    }
  });
});
