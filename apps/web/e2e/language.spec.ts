import { expect, test } from "@playwright/test";

test("the chosen language stays after a reload", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("combobox", { name: "Language" }).selectOption("vi");
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");

  await page.reload();
  await expect(page.getByRole("combobox", { name: "Ngôn ngữ" })).toHaveValue("vi");
});

test.describe("with a Vietnamese browser", () => {
  test.use({ locale: "vi-VN" });

  test("the UI starts in Vietnamese", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("combobox", { name: "Ngôn ngữ" })).toHaveValue("vi");
  });
});
