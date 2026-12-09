import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, test } from "vitest";
import { KaraokeSettingsButton } from "./karaoke-settings-button";

test("a choice is pressed at once and saved on this device (D55)", async () => {
  const user = userEvent.setup();
  render(<KaraokeSettingsButton />);
  // jsdom keeps the popover closed (hidden); the choices are still there.
  const choice = (name: string) => screen.getByRole("button", { name, hidden: true });

  expect(choice("Medium")).toHaveAttribute("aria-pressed", "true");
  await user.click(choice("Extra large"));
  await user.click(choice("Centre"));
  await user.click(choice("Off"));

  expect(choice("Extra large")).toHaveAttribute("aria-pressed", "true");
  expect(choice("Medium")).toHaveAttribute("aria-pressed", "false");
  expect(JSON.parse(localStorage.getItem("ca-ra.karaoke") ?? "{}")).toMatchObject({
    size: "xl",
    align: "center",
    lead: "0",
  });
});

test("Reset shows once something changed, and brings the defaults back", async () => {
  const user = userEvent.setup();
  render(<KaraokeSettingsButton />);
  const choice = (name: string) => screen.getByRole("button", { name, hidden: true });

  await user.click(choice("Small"));
  await user.click(choice("Reset"));

  expect(choice("Medium")).toHaveAttribute("aria-pressed", "true");
  expect(screen.queryByRole("button", { name: "Reset", hidden: true })).not.toBeInTheDocument();
});
