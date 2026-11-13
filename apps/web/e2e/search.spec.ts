import { expect, test } from "@playwright/test";

test("search by keyboard: type, move down, Enter opens the song", async ({ page }) => {
  await page.goto("/");
  const search = page.getByRole("combobox", { name: "Search songs" });

  await search.fill("son tung");
  const options = page.getByRole("listbox", { name: "Songs" }).getByRole("option");
  await expect(options).toHaveCount(3);
  await expect(page).toHaveURL(/\?q=son\+tung$/);

  await search.press("ArrowDown");
  const second = options.nth(1);
  await expect(second).toHaveAttribute("aria-selected", "true");
  const title = await second.locator("span").first().textContent();

  await search.press("Enter");
  await expect(page.getByRole("heading", { name: title ?? "" })).toBeVisible();
});

test("the query comes back from the URL", async ({ page }) => {
  await page.goto("/?q=lac+troi");
  const search = page.getByRole("combobox", { name: "Search songs" });
  await expect(search).toHaveValue("lac troi");

  await search.focus();
  await expect(page.getByRole("option", { name: /Lạc Trôi/ })).toBeVisible();
});

test("a bad query in the URL is ignored", async ({ page }) => {
  // Router search params are JSON: this `q` is a number, not a string.
  await page.goto("/?q=123");

  await expect(page.getByRole("combobox", { name: "Search songs" })).toHaveValue("");
});
