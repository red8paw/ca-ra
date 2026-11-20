import { expect, test } from "@playwright/test";

// D45: the session is in localStorage, so the CSP is the XSS defence. These run under the headers
// Cloudflare Pages sends (public/_headers, served by vite preview).

test("every page gets the CSP and the other security headers", async ({ request }) => {
  const headers = (await request.get("/")).headers();

  expect(headers["content-security-policy"]).toContain("script-src 'self'");
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
});

// INTERVIEW: only a real browser on the prod build can see a CSP violation; jsdom has no CSP at all.
test("the app breaks no CSP rule: search, player, lyrics and audio", async ({ page }) => {
  await page.addInitScript(() => {
    const violations: string[] = [];
    Object.assign(window, { violations });
    document.addEventListener("securitypolicyviolation", (event) =>
      violations.push(`${event.violatedDirective} ${event.blockedURI}`),
    );
  });

  await page.goto("/?q=nga");
  await page.getByRole("link", { name: /Ngã Tư Không Đèn/ }).click();
  const audio = page.locator("audio");
  await audio.evaluate(async (a: HTMLAudioElement) => {
    if (a.readyState < 1) {
      await new Promise((resolve) => a.addEventListener("loadedmetadata", resolve, { once: true }));
    }
  });
  await expect(page.getByLabel("Synced lyrics")).toBeVisible();

  expect(await page.evaluate(() => Reflect.get(window, "violations"))).toEqual([]);
});

// INTERVIEW: proof the CSP works: even if XSS gets a <script> into the page, the browser refuses to run it.
test("an injected inline script does not run", async ({ page }) => {
  await page.goto("/");

  // What an XSS would try: the browser refuses it, because script-src has no 'unsafe-inline'.
  await page.addScriptTag({ content: "window.injected = true" }).catch(() => {});

  expect(await page.evaluate(() => Reflect.get(window, "injected"))).toBeUndefined();
});
