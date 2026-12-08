import { fireEvent, render } from "@testing-library/react";
import { expect, test } from "vitest";
import { Cover } from "./cover";

test("the image fades in once it loads", () => {
  const { container } = render(<Cover src="cover.jpg" />);
  const img = container.querySelector("img")!;
  expect(img).not.toHaveAttribute("data-loaded");
  expect(img).toHaveAttribute("crossorigin", "anonymous");

  fireEvent.load(img);
  expect(img).toHaveAttribute("data-loaded", "true");
});

test("a file that can't be loaded leaves the empty box", () => {
  const { container } = render(<Cover src="cover.jpg" />);

  fireEvent.error(container.querySelector("img")!);
  expect(container.querySelector("img")).toBeNull();
  expect(container.firstElementChild).toHaveClass("aspect-square");
});
