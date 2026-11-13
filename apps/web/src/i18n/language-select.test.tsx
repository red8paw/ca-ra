import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, expect, test } from "vitest";
import { i18n } from "./i18n";
import { LanguageSelect } from "./language-select";

afterEach(async () => {
  await i18n.changeLanguage("en");
  localStorage.clear();
});

test("switching to Vietnamese translates the UI, sets <html lang> and saves the choice", async () => {
  const user = userEvent.setup();
  render(<LanguageSelect />);

  await user.selectOptions(screen.getByRole("combobox", { name: "Language" }), "vi");

  expect(screen.getByRole("combobox", { name: "Ngôn ngữ" })).toHaveValue("vi");
  expect(document.documentElement).toHaveAttribute("lang", "vi");
  expect(localStorage.getItem("ca-ra.language")).toBe("vi");
});
