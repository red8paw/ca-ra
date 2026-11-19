import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { renderWithProviders } from "../test/render";
import { AccountMenu } from "./account-menu";

vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "user" }) }));

test("Sign out sits in a popover behind one Account button, under the name; a user sees no Admin link", async () => {
  // jsdom keeps the popover closed: check the wiring. The E2E opens it.
  renderWithProviders(<AccountMenu />);

  const button = await screen.findByRole("button", { name: "Account" });
  const menu = screen.getByRole("heading", { name: "Sam Doan", hidden: true }).closest("[popover]");
  expect(menu).toHaveAttribute("popover", "auto");
  expect(button).toHaveAttribute("popovertarget", menu?.id);
  expect(await screen.findByRole("button", { name: "Sign out", hidden: true })).toBeInTheDocument();
  expect(
    screen.queryByRole("link", { name: "Admin dashboard", hidden: true }),
  ).not.toBeInTheDocument();
});
