import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { ShortcutsButton } from "./shortcuts-button";

// jsdom has no popover API: check the wiring; the browser opens and closes it (Escape, a click outside).
test("the button opens a list of the player's keys", () => {
  render(<ShortcutsButton />);
  const button = screen.getByRole("button", { name: "Keyboard shortcuts" });
  const list = screen.getByRole("heading", {
    name: "Keyboard shortcuts",
    hidden: true,
  }).parentElement;

  expect(list).toHaveAttribute("popover", "auto");
  expect(button).toHaveAttribute("popovertarget", list?.id);
  expect(list).toHaveTextContent(/Space\s*Play \/ pause/);
  expect(list).toHaveTextContent(/↑ ↓\s*Previous \/ next line/);
});
