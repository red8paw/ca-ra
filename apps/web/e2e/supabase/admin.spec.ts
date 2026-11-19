import { e2eRequestedVideoId } from "@ca-ra/supabase-api/e2e";
import { expect, test } from "@playwright/test";
import { adminState } from "./states";

// D45: the admin flow through the real RLS and SQL functions. The worker isn't part of the test:
// if it runs, it fails the job (the video doesn't exist), and the song stays at the audio step.
test.use({ storageState: adminState, trace: "retain-on-failure" });
// A retry can't pass: the first run already approved the request. Show the first error, with its trace.
test.describe.configure({ retries: 0 });

test("the admin approves a request: the song starts at the audio step", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/requests$/);

  const approve = page.getByRole("button", { name: `Approve ${e2eRequestedVideoId}` });
  // D59: YouTube's oEmbed answered, under the CSP: it has no video with this made-up id.
  await expect(page.getByRole("listitem").filter({ has: approve })).toContainText(
    "Not available on YouTube",
  );
  await approve.click();
  await page.getByLabel("Title").fill("[e2e] Approved");
  await page.getByLabel("Artist").fill("E2E");
  await page.getByRole("button", { name: "Create song" }).click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("[e2e] Approved");
  // The artist under the title; the stage and its job's status in the badge (D77).
  const header = page.getByRole("article").locator("header");
  await expect(header.getByText("E2E", { exact: true })).toBeVisible();
  await expect(header.getByText(/^Audio · /)).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: /^Audio · / })).toHaveCount(1);
});
