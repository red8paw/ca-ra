import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { renderWithProviders } from "../test/render";
import { AdminGate, AdminLink } from "./admin-gate";

vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "user" }) }));

test("a user sees no Admin link, and admin pages say admins only", async () => {
  renderWithProviders(
    <>
      <AdminLink />
      <AdminGate>
        <p>Admin page</p>
      </AdminGate>
    </>,
  );

  expect(await screen.findByRole("alert")).toHaveTextContent("Admins only.");
  expect(screen.queryByText("Admin page")).not.toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Admin dashboard" })).not.toBeInTheDocument();
});
