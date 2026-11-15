import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, expect, test } from "vitest";
import { ThemeSelect } from "./theme-select";

afterEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

test("starts on the system theme and sets nothing on <html>", () => {
  render(<ThemeSelect />);

  expect(screen.getByRole("combobox", { name: "Theme" })).toHaveValue("system");
  expect(document.documentElement).not.toHaveAttribute("data-theme");
});

test("picking a theme sets <html data-theme> and saves it; System removes it", async () => {
  const user = userEvent.setup();
  render(<ThemeSelect />);
  const select = screen.getByRole("combobox", { name: "Theme" });

  await user.selectOptions(select, "light");
  expect(document.documentElement).toHaveAttribute("data-theme", "light");
  expect(localStorage.getItem("ca-ra.theme")).toBe("light");

  await user.selectOptions(select, "system");
  expect(document.documentElement).not.toHaveAttribute("data-theme");
});

test("starts on the saved theme", () => {
  localStorage.setItem("ca-ra.theme", "dark");
  render(<ThemeSelect />);

  expect(screen.getByRole("combobox", { name: "Theme" })).toHaveValue("dark");
});
