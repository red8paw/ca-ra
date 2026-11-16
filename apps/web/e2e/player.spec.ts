import { expect, test } from "@playwright/test";

// D30: the audio and lyrics come from the public sample bucket, so this test needs the network.
test("a song shows its lyrics on the canvas and switches sound at the same position", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Ngã Tư Không Đèn/ }).click();
  await expect(page.getByRole("heading", { name: "Ngã Tư Không Đèn" })).toBeVisible();

  // The canvas has drawn the first lines in the theme's light ink: some pixels are light, not transparent
  // (an unresolved light-dark() token would draw in the default black, D54).
  const canvas = page.getByLabel("Synced lyrics");
  await expect
    .poll(() =>
      canvas.evaluate((c: HTMLCanvasElement) => {
        const pixels = c.getContext("2d")?.getImageData(0, 0, c.width, c.height).data ?? [];
        for (let i = 0; i < pixels.length; i += 4) {
          const [r = 0, g = 0, b = 0, a = 0] = pixels.slice(i, i + 4);
          if (a > 0 && r > 150 && g > 150 && b > 150) return true;
        }
        return false;
      }),
    )
    .toBe(true);

  const audio = page.locator("audio");
  await audio.evaluate(async (a: HTMLAudioElement) => {
    if (a.readyState < 1) {
      await new Promise((resolve) => a.addEventListener("loadedmetadata", resolve, { once: true }));
    }
    a.currentTime = 30;
    await new Promise((resolve) => a.addEventListener("seeked", resolve, { once: true }));
  });
  const canvasPixels = () => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL());
  // Two animation frames: the canvas has drawn at 30 s.
  await canvas.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  const at30 = await canvasPixels();

  // Two quick clicks: the second is ignored while the first file loads, so the song keeps its place.
  await page.getByRole("button", { name: "Original" }).click();
  await page.getByRole("button", { name: "Vocals only" }).click();

  // While the new file loads, the canvas keeps showing 30 s, not the first line.
  expect(await canvasPixels()).toBe(at30);

  await expect(page.getByRole("button", { name: "Original" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect
    .poll(() =>
      audio.evaluate((a: HTMLAudioElement) => ({
        original: a.src.endsWith("/original.mp3"),
        samePosition: Math.abs(a.currentTime - 30) < 0.5,
      })),
    )
    .toEqual({ original: true, samePosition: true });

  // Click a line to sing from it: the song moves to that line's start in the lyrics file.
  await audio.evaluate((a: HTMLAudioElement) => a.pause());
  const lineStarts = await page.evaluate(async () => {
    const url = performance
      .getEntriesByType("resource")
      .map((entry) => entry.name)
      .find((name) => name.endsWith("karaoke.json"));
    const file: { lines: { start: number }[] } = await (await fetch(url ?? "")).json();
    return file.lines.map((line) => line.start);
  });
  const box = await canvas.boundingBox();
  if (!box) throw new Error("No canvas box");
  await page.mouse.click(box.x + 40, box.y + box.height * 0.45);
  await expect
    .poll(() =>
      audio.evaluate(
        (a: HTMLAudioElement, starts) =>
          starts.some((start) => Math.abs(start - a.currentTime) < 0.01),
        lineStarts,
      ),
    )
    .toBe(true);
});

test.describe("on a 320 px phone", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("the player fits: no sideways scroll", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /Ngã Tư Không Đèn/ }).click();
    await expect(page.getByLabel("Synced lyrics")).toBeVisible();

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
  });
});

test("the shortcuts list opens; Space still plays; Escape closes it", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Ngã Tư Không Đèn/ }).click();
  const audio = page.locator("audio");
  await audio.evaluate((a: HTMLAudioElement) => (a.muted = true));

  await page.getByRole("button", { name: "Keyboard shortcuts" }).click();
  const title = page.getByRole("heading", { name: "Keyboard shortcuts" });
  await expect(title).toBeVisible();

  await page.keyboard.press("Space");
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.paused)).toBe(false);
  await page.keyboard.press("Escape");
  await expect(title).toBeHidden();
});

test("after a click on the star, Space plays the song and leaves the star alone", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Ngã Tư Không Đèn/ }).click();
  const audio = page.locator("audio");
  await audio.evaluate((a: HTMLAudioElement) => (a.muted = true));
  const star = page.getByRole("button", { name: "Favourite" });

  await star.click();
  await expect(star).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Space");

  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.paused)).toBe(false);
  await expect(star).toHaveAttribute("aria-pressed", "true");
});

test("lyrics settings change the canvas at once and stay after a reload (D55)", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Ngã Tư Không Đèn/ }).click();
  const canvas = page.getByLabel("Synced lyrics");
  await expect(canvas).toBeVisible();
  const settings = page.getByRole("button", { name: "Lyrics settings" });
  const before = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL());

  await settings.click();
  await page.getByRole("button", { name: "Extra large" }).click();
  await expect
    .poll(() => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL()))
    .not.toBe(before);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Extra large" })).toBeHidden();

  await page.reload();
  await page.getByRole("button", { name: "Lyrics settings" }).click();
  await expect(page.getByRole("button", { name: "Extra large" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("a picked lyrics font loads from our own site, under the CSP (D55)", async ({ page }) => {
  const fontFiles: string[] = [];
  page.on("requestfinished", (request) => {
    if (request.url().endsWith(".woff2")) fontFiles.push(new URL(request.url()).origin);
  });
  await page.goto("/");
  await page.getByRole("link", { name: /Ngã Tư Không Đèn/ }).click();
  const canvas = page.getByLabel("Synced lyrics");
  await expect(canvas).toBeVisible();
  const before = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL());

  await page.getByRole("button", { name: "Lyrics settings" }).click();
  await page.getByRole("combobox", { name: "Font" }).selectOption("nunito");

  await expect
    .poll(() => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL()))
    .not.toBe(before);
  expect(new Set(fontFiles)).toEqual(new Set([new URL(page.url()).origin]));
});

test("in the lyrics settings, Space plays after a click; a click on the lyrics only closes them", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Ngã Tư Không Đèn/ }).click();
  const audio = page.locator("audio");
  await audio.evaluate((a: HTMLAudioElement) => (a.muted = true));
  const large = page.getByRole("button", { name: "Large", exact: true });

  await page.getByRole("button", { name: "Lyrics settings" }).click();
  await large.click();
  await page.keyboard.press("Space");
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.paused)).toBe(false);
  // At 30 s a line is drawn at 45% of the canvas height (the line-click test above clicks it too).
  await audio.evaluate(async (a: HTMLAudioElement) => {
    a.pause();
    a.currentTime = 30;
    await new Promise((resolve) => a.addEventListener("seeked", resolve, { once: true }));
  });

  const canvas = page.getByLabel("Synced lyrics");
  const box = await canvas.boundingBox();
  if (!box) throw new Error("No canvas box");
  await page.mouse.click(box.x + 40, box.y + box.height * 0.45);
  await expect(large).toBeHidden();
  expect(await audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBe(30);
});

test("after the header's Settings menu is closed, Space plays the song", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Ngã Tư Không Đèn/ }).click();
  const audio = page.locator("audio");
  await audio.evaluate((a: HTMLAudioElement) => (a.muted = true));

  // exact: the player also has "Lyrics settings".
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Theme" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Space");

  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.paused)).toBe(false);
  await expect(page.getByRole("combobox", { name: "Theme" })).toBeHidden();
});

test("a failed audio load says so, and Try again reloads the player", async ({ page }) => {
  // What an expired signed URL returns (D10).
  await page.route("**/*.mp3", (route) => route.fulfill({ status: 400 }));
  await page.goto("/");
  await page.getByRole("link", { name: /Ngã Tư Không Đèn/ }).click();
  await expect(page.getByRole("alert")).toHaveText("Could not load the audio.");

  await page.unrouteAll();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
  await expect(page.getByRole("alert")).toBeHidden();
});
