import { e2eSongs } from "@ca-ra/supabase-api/e2e";
import { expect, test } from "@playwright/test";
import { adminState, userState } from "./states";

test.use({ trace: "retain-on-failure" });

// D62: two people, two browsers, through the real RLS. The host's page sees the guest's song on its next poll.
test("a guest opens the room link and adds a song; the host's screen shows it", async ({
  browser,
}) => {
  const host = await (await browser.newContext({ storageState: adminState })).newPage();
  await host.goto("/");
  await host.getByRole("button", { name: "Start a room" }).click();
  await expect(host).toHaveURL(/\/rooms\/[\w-]+$/);

  const guest = await (await browser.newContext({ storageState: userState })).newPage();
  await guest.goto(host.url());
  await expect(guest.getByText("No songs yet. Add the first one.")).toBeVisible();
  await guest.getByRole("combobox", { name: "Search songs" }).fill("published");
  // A string matches part of the name (title and artist).
  await guest.getByRole("option", { name: e2eSongs.published.title }).click();
  await expect(guest.getByText(`Added “${e2eSongs.published.title}”.`)).toBeVisible();

  // The poll runs every 5 s.
  const hostQueue = host.getByRole("list", { name: "Queue" });
  await expect(hostQueue).toContainText(e2eSongs.published.title, { timeout: 10_000 });
  // Only the host gets Skip.
  await expect(host.getByRole("button", { name: "Skip" })).toBeVisible();
  await expect(guest.getByRole("button", { name: "Skip" })).toBeHidden();
});
