import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { renderWithProviders } from "../test/render";
import { SettingsMenu } from "./settings-menu";

vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "user" }) }));

test("language, theme and sign out sit in a popover behind one Settings button", async () => {
  // jsdom keeps the popover closed: check the wiring. The E2E opens it.
  renderWithProviders(<SettingsMenu />);

  const button = await screen.findByRole("button", { name: "Settings" });
  const menu = screen.getByRole("heading", { name: "Settings", hidden: true }).parentElement;
  expect(menu).toHaveAttribute("popover", "auto");
  expect(button).toHaveAttribute("popovertarget", menu?.id);
  for (const name of ["Language", "Theme"]) {
    expect(screen.getByRole("combobox", { name, hidden: true })).toBeInTheDocument();
  }
  expect(await screen.findByRole("button", { name: "Sign out", hidden: true })).toBeInTheDocument();
});
