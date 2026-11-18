import { ApiError } from "@ca-ra/supabase-api";
import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { focusManager } from "@tanstack/react-query";
import { act, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { api } from "../api/api";
import { SongList } from "../songs/song-list";
import { renderWithProviders } from "../test/render";
import { AuthGate, SignOutButton } from "./auth-gate";

vi.mock(import("../api/api"), () => ({ api: createFakeApi() }));

// The tests share one fake: each starts signed out, whatever the last one did.
beforeEach(() => api.signOut());

const App = () => (
  <>
    <SignOutButton />
    <AuthGate>
      <SongList view="grid" />
    </AuthGate>
  </>
);

test("signed out: the sign-in screen; signing in shows the page, signing out hides it again", async () => {
  const user = userEvent.setup();
  renderWithProviders(<App />);

  await user.click(await screen.findByRole("button", { name: "Sign in with Google" }));
  // Songs, whichever ones the list renders (D60: jsdom has no layout to place them).
  expect(await screen.findAllByRole("link", { name: /\d+:\d\d$/ })).not.toHaveLength(0);

  await user.click(screen.getByRole("button", { name: "Sign out" }));
  expect(await screen.findByRole("button", { name: "Sign in with Google" })).toBeInTheDocument();
  expect(screen.queryAllByRole("link", { name: /\d+:\d\d$/ })).toHaveLength(0);
  expect(screen.queryByRole("button", { name: "Sign out" })).not.toBeInTheDocument();
});

test("shows an error when the session can't be checked", async () => {
  vi.spyOn(api, "getCurrentProfile").mockRejectedValue(new TypeError("Failed to fetch"));
  renderWithProviders(<App />);

  expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't check your sign-in");
});

test("Try again checks the session again: back online, the sign-in screen shows", async () => {
  const user = userEvent.setup();
  const check = vi
    .spyOn(api, "getCurrentProfile")
    .mockRejectedValueOnce(new TypeError("Failed to fetch"));
  renderWithProviders(<App />);

  await user.click(await screen.findByRole("button", { name: "Try again" }));

  expect(await screen.findByRole("button", { name: "Sign in with Google" })).toBeInTheDocument();
  expect(check).toHaveBeenCalledTimes(2);
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("shows an error when signing in fails", async () => {
  const user = userEvent.setup();
  vi.spyOn(api, "signIn").mockRejectedValue(new ApiError("forbidden"));
  renderWithProviders(<App />);

  await user.click(await screen.findByRole("button", { name: "Sign in with Google" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Sign-in didn't work");
});

test("a failed background check keeps the page: the user is still signed in", async () => {
  const user = userEvent.setup();
  renderWithProviders(<App />);
  await user.click(await screen.findByRole("button", { name: "Sign in with Google" }));
  await screen.findByRole("link", { name: /Ngã Tư Không Đèn/ });

  const check = vi
    .spyOn(api, "getCurrentProfile")
    .mockRejectedValue(new TypeError("Failed to fetch"));
  // Coming back to the tab checks the session again (TanStack Query's refetchOnWindowFocus).
  act(() => {
    focusManager.setFocused(false);
    focusManager.setFocused(true);
  });
  await vi.waitFor(() => expect(check).toHaveBeenCalled());

  // Songs, whichever ones the list renders (D60: jsdom has no layout to place them).
  expect(await screen.findAllByRole("link", { name: /\d+:\d\d$/ })).not.toHaveLength(0);
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("shows an error when signing out fails", async () => {
  const user = userEvent.setup();
  renderWithProviders(<App />);
  await user.click(await screen.findByRole("button", { name: "Sign in with Google" }));
  vi.spyOn(api, "signOut").mockRejectedValue(new TypeError("Failed to fetch"));

  await user.click(await screen.findByRole("button", { name: "Sign out" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Could not sign out. Try again.");
});
