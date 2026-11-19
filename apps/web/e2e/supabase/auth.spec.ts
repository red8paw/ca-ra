import { e2eSongs } from "@ca-ra/supabase-api/e2e";
import { expect, test, type Page } from "@playwright/test";
import { userState } from "./states";

// D45: the real sign-in state, the real RLS, under the real CSP (vite preview sends public/_headers).

const signInButton = (page: Page) => page.getByRole("button", { name: "Sign in with Google" });
// A string name matches part of the text: the option also holds the artist.
const songOption = (page: Page, title: string) => page.getByRole("option", { name: title });

test("signed out: every page asks to sign in, even a song's", async ({ page }) => {
  await page.goto(`/songs/${e2eSongs.published.id}`);

  await expect(signInButton(page)).toBeVisible();
  await expect(page.getByText(e2eSongs.published.title)).toHaveCount(0);
});

test.describe("user", () => {
  test.use({ storageState: userState });

  test("sees published songs only, with no CSP violation", async ({ page }) => {
    // Like security-headers.spec.ts: the browser reports each violation as an event.
    await page.addInitScript(() => {
      const violations: string[] = [];
      Object.assign(window, { violations });
      document.addEventListener("securitypolicyviolation", (event) =>
        violations.push(`${event.violatedDirective} ${event.blockedURI}`),
      );
    });

    await page.goto("/");
    // D60: the list renders only the rows on screen, and the project holds many real songs, so
    // search instead. Both e2e titles match "e2e": the RLS check below still means something.
    await page.getByRole("combobox", { name: "Search songs" }).fill("e2e");

    await expect(songOption(page, e2eSongs.published.title)).toBeVisible();
    await expect(songOption(page, e2eSongs.review.title)).toHaveCount(0);
    expect(await page.evaluate(() => Reflect.get(window, "violations"))).toEqual([]);
  });

  test("an unpublished song is not found", async ({ page }) => {
    await page.goto(`/songs/${e2eSongs.review.id}`);

    await expect(page.getByRole("heading", { name: "This song does not exist." })).toBeVisible();
  });

  // Last in the file: signing out ends this session on the server too.
  test("signing out stays signed out after a reload", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Account" }).click();
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(signInButton(page)).toBeVisible();

    await page.reload();
    await expect(signInButton(page)).toBeVisible();
  });
});
