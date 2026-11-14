import { ApiError } from "@ca-ra/supabase-api";
import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { api } from "../api/api";
import { SongList } from "../songs/song-list";
import { renderWithProviders } from "../test/render";
import { AuthGate, SignOutButton } from "./auth-gate";

vi.mock(import("../api/api"), () => ({ api: createFakeApi() }));

const App = () => (
  <>
    <SignOutButton />
    <AuthGate>
      <SongList />
    </AuthGate>
  </>
);

test("signed out: the sign-in screen; signing in shows the page, signing out hides it again", async () => {
  const user = userEvent.setup();
  renderWithProviders(<App />);

  await user.click(await screen.findByRole("button", { name: "Sign in with Google" }));
  expect(await screen.findByRole("link", { name: /Ngã Tư Không Đèn/ })).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Sign out" }));
  expect(await screen.findByRole("button", { name: "Sign in with Google" })).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: /Ngã Tư Không Đèn/ })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Sign out" })).not.toBeInTheDocument();
});

test("shows an error when the session can't be checked", async () => {
  vi.spyOn(api, "getCurrentProfile").mockRejectedValue(new TypeError("Failed to fetch"));
  renderWithProviders(<App />);

  expect(await screen.findByRole("alert")).toHaveTextContent("Could not check your session.");
});

test("shows an error when signing in fails", async () => {
  const user = userEvent.setup();
  vi.spyOn(api, "signIn").mockRejectedValue(new ApiError("forbidden"));
  renderWithProviders(<App />);

  await user.click(await screen.findByRole("button", { name: "Sign in with Google" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Could not sign in.");
});
