import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, expect, test } from "vitest";
import { i18n } from "./i18n";
import { LanguageSwitch } from "./language-switch";

afterEach(async () => {
  await i18n.changeLanguage("en");
  localStorage.clear();
});

test("VI translates the UI, sets <html lang>, saves the choice and becomes the pressed one", async () => {
  const user = userEvent.setup();
  render(<LanguageSwitch />);
  expect(screen.getByRole("group", { name: "Language" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /English/ })).toHaveAttribute("aria-pressed", "true");

  await user.click(screen.getByRole("button", { name: /Tiếng Việt/ }));

  expect(screen.getByRole("group", { name: "Ngôn ngữ" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /Tiếng Việt/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(screen.getByRole("button", { name: /English/ })).toHaveAttribute("aria-pressed", "false");
  expect(document.documentElement).toHaveAttribute("lang", "vi");
  expect(localStorage.getItem("ca-ra.language")).toBe("vi");
});
