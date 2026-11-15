import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { renderWithProviders } from "../test/render";
import { SettingsMenu } from "./settings-menu";

vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "user" }) }));

const renderMenu = () => renderWithProviders(<SettingsMenu />);

afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, "popover");
});

test("language, theme and sign out sit in a popover behind one Settings button", async () => {
  // jsdom has no popover API: pretend it has, and check the wiring. The E2E opens it.
  Object.defineProperty(HTMLElement.prototype, "popover", { value: null, configurable: true });
  renderMenu();

  const button = await screen.findByRole("button", { name: "Settings" });
  const menu = screen.getByRole("heading", { name: "Settings", hidden: true }).parentElement;
  expect(menu).toHaveAttribute("popover", "auto");
  expect(button).toHaveAttribute("popovertarget", menu?.id);
  for (const name of ["Language", "Theme"]) {
    expect(screen.getByRole("combobox", { name, hidden: true })).toBeInTheDocument();
  }
  expect(await screen.findByRole("button", { name: "Sign out", hidden: true })).toBeInTheDocument();
});

test("without popover support (Safari < 17) the controls sit in the header", async () => {
  renderMenu();

  expect(screen.queryByRole("button", { name: "Settings" })).not.toBeInTheDocument();
  expect(await screen.findByRole("combobox", { name: "Theme" })).toBeVisible();
  expect(await screen.findByRole("button", { name: "Sign out" })).toBeVisible();
});
