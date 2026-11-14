import { render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { ShortcutsButton } from "./shortcuts-button";

// jsdom has no popover API: pretend it has, and check the wiring. The E2E opens it in a real browser.
const setPopoverSupport = (supported: boolean) => {
  if (supported)
    Object.defineProperty(HTMLElement.prototype, "popover", { value: null, configurable: true });
  else Reflect.deleteProperty(HTMLElement.prototype, "popover");
};
afterEach(() => setPopoverSupport(false));

test("without popover support (Safari < 17) there is no button", () => {
  render(<ShortcutsButton />);

  expect(screen.queryByRole("button", { name: "Keyboard shortcuts" })).not.toBeInTheDocument();
});

test("the button opens a list of the player's keys", () => {
  setPopoverSupport(true);
  render(<ShortcutsButton />);
  const button = screen.getByRole("button", { name: "Keyboard shortcuts" });
  const list = screen.getByRole("heading", {
    name: "Keyboard shortcuts",
    hidden: true,
  }).parentElement;

  expect(list).toHaveAttribute("popover", "auto");
  expect(button).toHaveAttribute("popovertarget", list?.id);
  expect(list).toHaveTextContent(/Space\s*Play \/ pause/);
  expect(list).toHaveTextContent(/← →\s*Back \/ forward 5 seconds/);
  expect(list).toHaveTextContent(/↑ ↓\s*Previous \/ next line/);
});
