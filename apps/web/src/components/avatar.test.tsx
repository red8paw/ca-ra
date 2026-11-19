import { fireEvent, render } from "@testing-library/react";
import { expect, test } from "vitest";
import { Avatar } from "./avatar";

const photo = "https://lh3.googleusercontent.com/a/photo";

test("shows the photo; when it fails to load, the name's first letter", () => {
  const { container } = render(<Avatar name="nguyễn An" avatarUrl={photo} className="size-7" />);
  const img = container.querySelector("img");
  expect(img).toHaveAttribute("src", photo);
  expect(img).toHaveAttribute("referrerpolicy", "no-referrer");

  fireEvent.error(img!);
  expect(container).toHaveTextContent(/^N$/);
});

test("no photo and no name: a person icon", () => {
  const { container } = render(<Avatar name={null} avatarUrl={null} className="size-7" />);
  expect(container.querySelector("svg")).toBeInTheDocument();
});
