// Screenshots one page in light and dark, on desktop and phone, to look at before a UI change is done
// (AGENTS.md, UI). Needs the dev server (`pnpm dev`, the fake Api). Usage: `pnpm screenshot /songs/XXTST2600001`.
import { chromium } from "@playwright/test";

const path = process.argv[2] ?? "/";
const baseUrl = process.env.BASE_URL ?? "http://localhost:5173";
// Gitignored. Playwright empties it on every E2E run.
const outDir = "test-results/screenshots";
const name = path.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "home";

const viewports = { desktop: { width: 1280, height: 720 }, phone: { width: 390, height: 844 } };

const browser = await chromium.launch();
for (const [device, viewport] of Object.entries(viewports)) {
  for (const colorScheme of ["light", "dark"] as const) {
    const page = await browser.newPage({ viewport, colorScheme });
    await page.goto(new URL(path, baseUrl).href);
    // After the data loads and the transitions end: a screenshot mid-transition shows the wrong colours.
    await page.waitForTimeout(1000);
    const file = `${outDir}/${name}-${device}-${colorScheme}.png`;
    await page.screenshot({ path: file, fullPage: true });
    console.log(`apps/web/${file}`);
    await page.close();
  }
}
await browser.close();
