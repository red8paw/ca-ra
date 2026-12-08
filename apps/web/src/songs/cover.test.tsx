import { fireEvent, render } from "@testing-library/react";
import { expect, test } from "vitest";
import { Thumbnail } from "./thumbnail";

const thumbnail = {
  src: "mq.jpg",
  srcSet: "mq.jpg 320w, sd.jpg 640w",
  fallbackSrcSet: "mq.jpg 320w",
  width: 320,
  height: 180,
};

// In a 500 px box, a srcset file's naturalWidth (in CSS pixels) is about 500. YouTube answers a missing
// 640w file with 404 and a 120×90 grey image, which the browser loads: 120 × 500 / 640 ≈ 94.
const loadWithWidth = (img: HTMLImageElement, naturalWidth: number) => {
  Object.defineProperty(img, "clientWidth", { value: 500, configurable: true });
  Object.defineProperty(img, "naturalWidth", { value: naturalWidth, configurable: true });
  fireEvent.load(img);
};

test("a real image shows", () => {
  const { container } = render(<Thumbnail thumbnail={thumbnail} sizes="500px" />);
  const img = container.querySelector("img")!;
  loadWithWidth(img, 500);
  expect(img).toHaveAttribute("data-loaded", "true");
});

test("a missing large size falls back to the sizes that almost always exist; a removed video, the empty box", () => {
  const { container } = render(<Thumbnail thumbnail={thumbnail} sizes="500px" />);
  const img = container.querySelector("img")!;
  expect(img).toHaveAttribute("srcset", thumbnail.srcSet);

  loadWithWidth(img, 94);
  expect(img).toHaveAttribute("srcset", thumbnail.fallbackSrcSet);
  expect(img).not.toHaveAttribute("data-loaded");

  fireEvent.error(img);
  expect(container.querySelector("img")).toBeNull();
});
