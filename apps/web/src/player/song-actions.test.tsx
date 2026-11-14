import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { SongActions } from "./song-actions";

const setClipboard = (clipboard: Pick<Clipboard, "writeText"> | undefined) =>
  Object.defineProperty(navigator, "clipboard", { value: clipboard, configurable: true });

test("copy link copies the page URL and says so", async () => {
  const writeText = vi.fn(() => Promise.resolve());
  setClipboard({ writeText });
  render(<SongActions />);

  fireEvent.click(screen.getByRole("button", { name: "Copy link" }));

  expect(await screen.findByText("Link copied")).toBeInTheDocument();
  expect(writeText).toHaveBeenCalledWith(window.location.href);
});

test.each([
  ["no clipboard (a non-secure page)", undefined],
  ["the browser refuses", { writeText: () => Promise.reject(new Error("denied")) }],
])("copy link says it failed: %s", async (_name, clipboard) => {
  setClipboard(clipboard);
  render(<SongActions />);

  fireEvent.click(screen.getByRole("button", { name: "Copy link" }));

  expect(await screen.findByText("Could not copy the link")).toBeInTheDocument();
});

test("the star toggles", () => {
  render(<SongActions />);
  const star = screen.getByRole("button", { name: "Favourite" });

  fireEvent.click(star);

  expect(star).toHaveAttribute("aria-pressed", "true");
});
