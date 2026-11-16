import { expect, test, type Page } from "@playwright/test";

const addSong = async (page: Page, query: string, title: RegExp) => {
  await page.getByRole("combobox", { name: "Search songs" }).fill(query);
  await page.getByRole("option", { name: title }).click();
};

// D62, D30: the host's screen plays the queue (sample audio from the CDN); when a song ends, the next one starts.
test("a room plays its queue in order, one song after another", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start a room" }).click();
  await expect(page.getByRole("heading", { name: "Karaoke room" })).toBeVisible();

  await addSong(page, "ngã tư", /Ngã Tư Không Đèn/);
  await addSong(page, "perfect", /Perfect/);

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ngã Tư Không Đèn");
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await page.locator("audio").evaluate(async (a: HTMLAudioElement) => {
    a.muted = true;
    if (a.readyState < 1) {
      await new Promise((resolve) => a.addEventListener("loadedmetadata", resolve, { once: true }));
    }
    a.currentTime = a.duration - 0.5;
  });

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Perfect");
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  const queue = page.getByRole("list", { name: "Queue" }).getByRole("listitem");
  await expect(queue).toHaveCount(1);
});
