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
  const option = (await second.textContent()) ?? "";

  await search.press("Enter");
  // The player's title is the chosen song's (the option shows title and artist).
  const title = page.getByRole("heading", { level: 1 });
  await expect(page).toHaveURL(/\/songs\//);
  await expect
    .poll(async () => option.includes((await title.textContent()) || "no title yet"))
    .toBe(true);
});

test("the query comes back from the URL", async ({ page }) => {
  await page.goto("/?q=lac+troi");
  const search = page.getByRole("combobox", { name: "Search songs" });
  await expect(search).toHaveValue("lac troi");

  await search.focus();
  await expect(page.getByRole("option", { name: /Lạc Trôi/ })).toBeVisible();
});

test("a query of digits typed in the URL is kept", async ({ page }) => {
  // The router reads `?q=3107` as JSON: a number. "3107" is a song title.
  await page.goto("/?q=3107");

  await expect(page.getByRole("combobox", { name: "Search songs" })).toHaveValue("3107");
});

test("a bad query in the URL is ignored", async ({ page }) => {
  await page.goto(`/?q=${encodeURIComponent('{"a":1}')}`);

  await expect(page.getByRole("combobox", { name: "Search songs" })).toHaveValue("");
});

test("the logo clears the search, and Back brings it back", async ({ page }) => {
  await page.goto("/");
  const search = page.getByRole("combobox", { name: "Search songs" });
  await search.fill("lac");
  await expect(page).toHaveURL(/\?q=lac$/);

  await page.getByRole("link", { name: "Cà Ra" }).click();
  await expect(search).toHaveValue("");

  await page.goBack();
  await expect(search).toHaveValue("lac");
});

test("?songs=1000 adds made-up songs to search at scale (D44)", async ({ page }) => {
  // The list renders only the songs on screen (D60): count them by the list's size.
  const firstSong = page.locator("main li[aria-posinset='1']");

  await page.goto("/?songs=1000");
  await expect(firstSong).toHaveAttribute("aria-setsize", String(9 + 1000));

  // A bad value is ignored.
  await page.goto("/?songs=lots");
  await expect(firstSong).toHaveAttribute("aria-setsize", "9");
});
