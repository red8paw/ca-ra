import { expect, test, type Page } from "@playwright/test";

const addSong = async (page: Page, query: string, title: RegExp) => {
  await page.getByRole("combobox", { name: "Search songs" }).fill(query);
  await page.getByRole("option", { name: title }).click();
};

// D62, D30: the host's screen plays the queue (sample audio from the CDN); when a song ends, the next one starts.
// A song starts once its lyrics are downloaded: Pause gets more than the default 5 s (player.spec.ts).
test("a room plays its queue in order, one song after another", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start a room" }).click();
  await expect(page.getByRole("heading", { name: "Karaoke room" })).toBeVisible();

  await addSong(page, "ngã tư", /Ngã Tư Không Đèn/);
  await addSong(page, "perfect", /Perfect/);

  const singingNow = page.getByRole("region", { name: "Singing now" });
  await expect(singingNow).toContainText("Ngã Tư Không Đèn");
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible({ timeout: 15_000 });
  await page.getByRole("button", { name: "Full screen" }).click();
  await page.locator("audio").evaluate(async (a: HTMLAudioElement) => {
    a.muted = true;
    if (a.readyState < 1) {
      await new Promise((resolve) => a.addEventListener("loadedmetadata", resolve, { once: true }));
    }
    a.currentTime = a.duration - 0.5;
  });

  // The end of the file downloads first, then plays.
  await expect(singingNow).toContainText("Perfect", { timeout: 15_000 });
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible({ timeout: 15_000 });
  // D75: the next song keeps the room in full screen.
  expect(await page.evaluate(() => document.fullscreenElement?.tagName)).toBe("ARTICLE");
  await expect(page.getByRole("list", { name: "Up next" }).getByRole("listitem")).toHaveCount(0);
});
