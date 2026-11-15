import { expect, test } from "@playwright/test";

test("the chosen language stays after a reload", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("combobox", { name: "Language" }).selectOption("vi");
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");

  await page.reload();
  await page.getByRole("button", { name: "Cài đặt" }).click();
  await expect(page.getByRole("combobox", { name: "Ngôn ngữ" })).toHaveValue("vi");
});

test.describe("with a Vietnamese browser", () => {
  test.use({ locale: "vi-VN" });

  test("the UI starts in Vietnamese", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Cài đặt" }).click();

    await expect(page.getByRole("combobox", { name: "Ngôn ngữ" })).toHaveValue("vi");
  });
});

test.describe("on a 320 px phone", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("the header fits in both languages: no sideways scroll", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Settings" }).click();
    for (const language of ["en", "vi"]) {
      await page.getByRole("combobox", { name: /Language|Ngôn ngữ/ }).selectOption(language);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        320,
      );
    }
  });
});
