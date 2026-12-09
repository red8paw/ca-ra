import { createFakeApi } from "@ca-ra/backend-api/fake";
import { screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { renderWithProviders } from "../test/render";
import { Greeting } from "./greeting";

vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "user" }) }));

test("greets the user by the full name Google gives, the name highlighted", async () => {
  renderWithProviders(<Greeting />);

  const name = await screen.findByText("Nguyễn Hoàng Bảo Ngọc Thanh");
  expect(name.tagName).toBe("MARK");
  expect(name.parentElement).toHaveTextContent("Hi Nguyễn Hoàng Bảo Ngọc Thanh,");
});
