import { fireEvent, render } from "@testing-library/react";
import { expect, test } from "vitest";
import { Thumbnail } from "./thumbnail";

const thumbnail = { src: "/a.jpg", srcSet: "/a.jpg 320w, /b.jpg 480w", width: 320, height: 180 };

// alt="" hides the image from the accessibility tree, so it's found by tag.
const img = (container: HTMLElement) => container.querySelector("img");

test("lazy by default; shown once loaded", () => {
  const { container } = render(<Thumbnail thumbnail={thumbnail} sizes="96px" />);
  const image = img(container);

  expect(image).toHaveAttribute("loading", "lazy");
  expect(image).toHaveAttribute("fetchpriority", "auto");
  expect(image).toHaveAttribute("alt", "");
  expect(image).not.toHaveAttribute("data-loaded");
  fireEvent.load(image!);
  expect(image).toHaveAttribute("data-loaded", "true");
});

test("priority loads it eagerly, first", () => {
  const { container } = render(<Thumbnail thumbnail={thumbnail} sizes="96px" priority />);

  expect(img(container)).toHaveAttribute("loading", "eager");
  expect(img(container)).toHaveAttribute("fetchpriority", "high");
});

test("an image that fails leaves the empty box", () => {
  const { container } = render(<Thumbnail thumbnail={thumbnail} sizes="96px" />);

  fireEvent.error(img(container)!);

  expect(img(container)).toBeNull();
  expect(container.firstChild).toHaveClass("aspect-video");
});
