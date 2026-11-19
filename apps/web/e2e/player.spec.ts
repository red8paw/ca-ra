import { expect, test, type Page } from "@playwright/test";

/** Opens the sample song and waits for it to start by itself, then mutes and pauses it: Space must play it again. */
const openPaused = async (page: Page) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Ngã Tư Không Đèn/ }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  const audio = page.locator("audio");
  await audio.evaluate((a: HTMLAudioElement) => {
    a.muted = true;
    a.pause();
  });
  return audio;
};

// D30: the audio and lyrics come from the public sample bucket, so this test needs the network.
test("a song shows its lyrics on the canvas and switches sound at the same position", async ({
  page,
}) => {
  // Paused: the canvas only moves when the test moves the song.
  const audio = await openPaused(page);
  await expect(page.getByRole("heading", { name: "Ngã Tư Không Đèn" })).toBeVisible();

  // The canvas has drawn the first lines (their colour in each theme: theme.spec.ts).
  const canvas = page.getByLabel("Synced lyrics");
  await expect
    .poll(() =>
      canvas.evaluate((c: HTMLCanvasElement) =>
        (c.getContext("2d")?.getImageData(0, 0, c.width, c.height).data ?? []).some(
          (value, i) => i % 4 === 3 && value > 0,
        ),
      ),
    )
    .toBe(true);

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
  await page.getByRole("button", { name: "Instrumental" }).click();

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
  const audio = await openPaused(page);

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
  const audio = await openPaused(page);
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
  // Paused: only the setting changes the canvas.
  await openPaused(page);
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
  // Paused: only the setting changes the canvas.
  await openPaused(page);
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
  const audio = await openPaused(page);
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

test("after the header's Account menu is closed, Space plays the song", async ({ page }) => {
  const audio = await openPaused(page);

  await page.getByRole("button", { name: "Account" }).click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Space");

  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.paused)).toBe(false);
  await expect(page.getByRole("button", { name: "Sign out" })).toBeHidden();
});

test("after a click on the header's theme button, Space plays the song, not the button", async ({
  page,
}) => {
  const audio = await openPaused(page);

  await page.getByRole("button", { name: "Theme: System" }).click();
  await page.keyboard.press("Space");

  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.paused)).toBe(false);
  await expect(page.getByRole("button", { name: "Theme: Light" })).toBeVisible();
});

test("a failed audio load says so, and Try again reloads the player", async ({ page }) => {
  // What an expired signed URL returns (D10).
  await page.route("**/*.mp3", (route) => route.fulfill({ status: 400 }));
  await page.goto("/");
  await page.getByRole("link", { name: /Ngã Tư Không Đèn/ }).click();
  await expect(page.getByRole("alert")).toContainText("Couldn't load the audio");

  await page.unrouteAll();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(page.getByRole("alert")).toBeHidden();
});

/** A mono 16-bit WAV of one tone: its pitch is easy to measure. */
const toneWav = (hz: number, seconds: number, rate = 44100) => {
  const samples = rate * seconds;
  const wav = Buffer.alloc(44 + samples * 2);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + samples * 2, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16); // format chunk size
  wav.writeUInt16LE(1, 20); // PCM
  wav.writeUInt16LE(1, 22); // mono
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28); // bytes per second
  wav.writeUInt16LE(2, 32); // bytes per sample
  wav.writeUInt16LE(16, 34); // bits per sample
  wav.write("data", 36);
  wav.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i++) {
    wav.writeInt16LE(Math.round(16000 * Math.sin((2 * Math.PI * hz * i) / rate)), 44 + i * 2);
  }
  return wav;
};

test("Key up twice plays the song two semitones higher, through the WASM worklet, under the CSP (D57)", async ({
  page,
}) => {
  // The song is a 440 Hz tone. Its file needs CORS, like Supabase's: the <audio> is crossOrigin.
  await page.route("**/instrumental.mp3", (route) =>
    route.fulfill({
      body: toneWav(440, 10),
      contentType: "audio/wav",
      headers: { "Access-Control-Allow-Origin": "*" },
    }),
  );
  // Listen at the speakers: the app's AudioContext plays into an analyser, which passes the sound on.
  await page.addInitScript(() => {
    class ListenedContext extends AudioContext {
      constructor(options?: AudioContextOptions) {
        super(options);
        const analyser = new AnalyserNode(this, { fftSize: 32768 });
        analyser.connect(this.destination);
        Object.defineProperty(this, "destination", { value: analyser });
        Object.assign(window, { analyser });
      }
    }
    window.AudioContext = ListenedContext;
  });
  await page.goto("/");
  await page.getByRole("link", { name: /Ngã Tư Không Đèn/ }).click();

  // It starts by itself: the click on the song's link allows it.
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await page.getByRole("button", { name: "Key up" }).click();
  await page.getByRole("button", { name: "Key up" }).click();
  await expect(page.getByRole("status").filter({ hasText: "+2" })).toBeVisible();

  // The loudest frequency: 440 Hz × 2^(2/12) ≈ 493.9 Hz (one FFT bin is ~1.5 Hz).
  const loudestHz = () =>
    page.evaluate(() => {
      const analyser: unknown = Reflect.get(window, "analyser");
      if (!(analyser instanceof AnalyserNode)) return 0;
      const levels = new Float32Array(analyser.frequencyBinCount);
      analyser.getFloatFrequencyData(levels);
      return (levels.indexOf(Math.max(...levels)) * analyser.context.sampleRate) / analyser.fftSize;
    });
  await expect.poll(loudestHz).toBeCloseTo(493.9, -1);

  // A phone call or Siri stops the AudioContext (iOS calls it "interrupted"): Play must bring the sound back.
  const contextState = (action?: "suspend") =>
    page.evaluate(async (suspend) => {
      const analyser: unknown = Reflect.get(window, "analyser");
      const context = analyser instanceof AnalyserNode ? analyser.context : undefined;
      if (!(context instanceof AudioContext)) return "none";
      if (suspend) await context.suspend();
      return context.state;
    }, action === "suspend");
  expect(await contextState("suspend")).toBe("suspended");
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "Play" }).click();
  await expect.poll(() => contextState()).toBe("running");
});

/** The drifting shapes behind the player (D72). */
const drifts = (page: Page) =>
  page.evaluate(
    () =>
      document.getAnimations().filter((a) => (a as CSSAnimation).animationName === "drift").length,
  );
const circleColor = (page: Page) =>
  page
    .locator("article > div[aria-hidden] > div")
    .first()
    .evaluate((e) => getComputedStyle(e).backgroundColor);
const defaultYellow = "rgb(255, 206, 92)";

test("the background drifts in the cover's colours, and Still stops it (D72)", async ({ page }) => {
  await openPaused(page);
  await expect.poll(() => drifts(page)).toBeGreaterThan(4);
  expect(await circleColor(page)).not.toBe(defaultYellow);

  await page.getByRole("button", { name: "Lyrics settings" }).click();
  await page.getByRole("button", { name: "Still" }).click();
  expect(await drifts(page)).toBe(0);
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("nothing moves, and a thumbnail that can't load gives the default colours (D72)", async ({
    page,
  }) => {
    await page.route("https://i.ytimg.com/**", (route) => route.abort());
    await openPaused(page);
    await expect.poll(() => circleColor(page)).toBe(defaultYellow);
    expect(await drifts(page)).toBe(0);
  });
});

test("full screen shows the song only: the cover, the lyrics and the time (D75)", async ({
  page,
}) => {
  await openPaused(page);
  await page.getByRole("button", { name: "Full screen" }).click();

  await expect.poll(() => page.evaluate(() => document.fullscreenElement?.tagName)).toBe("ARTICLE");
  await expect(page.getByRole("heading", { name: "Ngã Tư Không Đèn" })).toBeInViewport();
  await expect(page.getByRole("slider", { name: "Position" })).toBeInViewport();
  await expect(page.getByRole("button", { name: "Original" })).toBeHidden();
});
