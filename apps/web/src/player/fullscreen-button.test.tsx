import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { FullscreenButton } from "./fullscreen-button";

// jsdom has no Fullscreen API: set what a browser reports.
const setFullscreen = (enabled: boolean | undefined, element: Element | null = null) => {
  Object.defineProperty(document, "fullscreenEnabled", { value: enabled, configurable: true });
  Object.defineProperty(document, "fullscreenElement", { value: element, configurable: true });
};
afterEach(() => setFullscreen(undefined));

test("hidden where the browser can't go full screen (iPhone Safari)", () => {
  setFullscreen(false);
  render(<FullscreenButton />);

  expect(screen.queryByRole("button", { name: "Full screen" })).not.toBeInTheDocument();
});

test("asks for full screen, and shows when the page is in it", () => {
  setFullscreen(true);
  const request = vi.fn(() => Promise.resolve());
  Object.defineProperty(document.documentElement, "requestFullscreen", {
    value: request,
    configurable: true,
  });
  render(<FullscreenButton />);
  const button = screen.getByRole("button", { name: "Full screen" });

  fireEvent.click(button);
  expect(request).toHaveBeenCalledOnce();

  setFullscreen(true, document.documentElement);
  fireEvent(document, new Event("fullscreenchange"));
  expect(button).toHaveAttribute("aria-pressed", "true");
});

test("already full screen (the next song): shows it, and a click exits", () => {
  setFullscreen(true, document.documentElement);
  const exit = vi.fn(() => Promise.resolve());
  Object.defineProperty(document, "exitFullscreen", { value: exit, configurable: true });
  render(<FullscreenButton />);
  const button = screen.getByRole("button", { name: "Full screen" });

  expect(button).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(button);
  expect(exit).toHaveBeenCalledOnce();
});

test("a mouse click gives the focus back to the page, so Space plays the song", () => {
  setFullscreen(true);
  Object.defineProperty(document.documentElement, "requestFullscreen", {
    value: () => Promise.resolve(),
    configurable: true,
  });
  render(<FullscreenButton />);
  const button = screen.getByRole("button", { name: "Full screen" });

  button.focus();
  fireEvent.click(button, { detail: 0 }); // keyboard
  expect(button).toHaveFocus();
  fireEvent.click(button, { detail: 1 }); // mouse
  expect(button).not.toHaveFocus();
});

test("full screen shows the song's article only, not the app (D75)", () => {
  setFullscreen(true);
  const request = vi.fn(() => Promise.resolve());
  render(
    <article>
      <FullscreenButton />
    </article>,
  );
  const article = screen.getByRole("article");
  Object.defineProperty(article, "requestFullscreen", { value: request, configurable: true });

  fireEvent.click(screen.getByRole("button", { name: "Full screen" }));
  expect(request).toHaveBeenCalledOnce();
});
