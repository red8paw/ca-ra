import { ApiError } from "@ca-ra/supabase-api";
import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { api } from "../api/api";
import { renderWithProviders } from "../test/render";
import { RequestSong } from "./request-song";

vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "user" }) }));

const send = async (link: string) => {
  const user = userEvent.setup();
  renderWithProviders(<RequestSong />);
  await user.type(await screen.findByRole("textbox", { name: "YouTube link" }), link);
  await user.click(screen.getByRole("button", { name: "Request this song" }));
};

test("a YouTube link sends a request for its video id", async () => {
  const requestSong = vi.spyOn(api, "requestSong");

  await send("https://youtu.be/dQw4w9WgXcQ");

  expect(await screen.findByRole("status")).toHaveTextContent("Thanks! An admin will add it.");
  expect(requestSong).toHaveBeenCalledWith("dQw4w9WgXcQ");
});

test("not a YouTube link: says so, and sends nothing", async () => {
  const requestSong = vi.spyOn(api, "requestSong");

  await send("https://vimeo.com/123");

  expect(await screen.findByRole("alert")).toHaveTextContent("Paste a YouTube video link.");
  expect(requestSong).not.toHaveBeenCalled();
});

test("a video the user already requested says so", async () => {
  vi.spyOn(api, "requestSong").mockRejectedValue(new ApiError("conflict"));

  await send("dQw4w9WgXcQ");

  expect(await screen.findByRole("alert")).toHaveTextContent("You already requested this song.");
});
