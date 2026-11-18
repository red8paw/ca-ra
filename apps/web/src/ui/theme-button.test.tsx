import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, expect, test } from "vitest";
import { ThemeButton } from "./theme-button";

afterEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

test("starts on the system theme and sets nothing on <html>", () => {
  render(<ThemeButton />);

  expect(screen.getByRole("button", { name: "Theme: System" })).toBeInTheDocument();
  expect(document.documentElement).not.toHaveAttribute("data-theme");
});

test("each click moves to the next theme, sets <html data-theme> and saves it; System removes it", async () => {
  const user = userEvent.setup();
  render(<ThemeButton />);

  await user.click(screen.getByRole("button", { name: "Theme: System" }));
  expect(document.documentElement).toHaveAttribute("data-theme", "light");
  expect(localStorage.getItem("ca-ra.theme")).toBe("light");

  await user.click(screen.getByRole("button", { name: "Theme: Light" }));
  expect(document.documentElement).toHaveAttribute("data-theme", "dark");

  await user.click(screen.getByRole("button", { name: "Theme: Dark" }));
  expect(document.documentElement).not.toHaveAttribute("data-theme");
  expect(screen.getByRole("button", { name: "Theme: System" })).toBeInTheDocument();
});

test("starts on the saved theme", () => {
  localStorage.setItem("ca-ra.theme", "dark");
  render(<ThemeButton />);

  expect(screen.getByRole("button", { name: "Theme: Dark" })).toBeInTheDocument();
});
