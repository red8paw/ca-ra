import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { KeyControls } from "./key-controls";
import { createPitchShift, type PitchShift } from "./pitch-shift";

// jsdom has no Web Audio: the real pitch shift runs in E2E (player.spec.ts).
vi.mock(import("./pitch-shift"), async (importOriginal) => ({
  ...(await importOriginal()),
  createPitchShift: vi.fn(),
}));

const setup = () => {
  const pitch = {
    setSemitones: vi.fn<PitchShift["setSemitones"]>(),
    delay: 0.12,
    close: vi.fn(() => Promise.resolve()),
  };
  vi.mocked(createPitchShift).mockClear().mockResolvedValue(pitch);
  const audioRef = { current: document.createElement("audio") };
  const delayRef = { current: 0 };
  const view = render(<KeyControls audioRef={audioRef} delayRef={delayRef} />);
  return { pitch, delayRef, view, user: userEvent.setup() };
};

test("starts in the song's key, without loading the pitch shift", () => {
  setup();

  expect(screen.getByRole("status")).toHaveTextContent("0");
  expect(createPitchShift).not.toHaveBeenCalled();
});

test("− / + move one semitone, from −6 to +6", async () => {
  const { pitch, user } = setup();
  const up = screen.getByRole("button", { name: "Key up" });
  const down = screen.getByRole("button", { name: "Key down" });

  await user.click(up);
  expect(screen.getByRole("status")).toHaveTextContent("+1");
  expect(pitch.setSemitones).toHaveBeenLastCalledWith(1);

  for (let i = 0; i < 7; i++) await user.click(up);
  expect(screen.getByRole("status")).toHaveTextContent("+6");

  for (let i = 0; i < 14; i++) await user.click(down);
  expect(screen.getByRole("status")).toHaveTextContent("−6");
  expect(pitch.setSemitones).toHaveBeenLastCalledWith(-6);
});

test("the first change loads the pitch shift once and gives its delay to the lyrics", async () => {
  const { delayRef, user } = setup();

  await user.click(screen.getByRole("button", { name: "Key up" }));
  await user.click(screen.getByRole("button", { name: "Key up" }));

  expect(createPitchShift).toHaveBeenCalledOnce();
  expect(delayRef.current).toBe(0.12);
});

test("clicks while the pitch shift loads all count", async () => {
  const { pitch, user } = setup();
  let loaded: (pitch: PitchShift) => void = () => {};
  vi.mocked(createPitchShift).mockReturnValue(new Promise((resolve) => (loaded = resolve)));

  await user.click(screen.getByRole("button", { name: "Key up" }));
  await user.click(screen.getByRole("button", { name: "Key up" }));
  loaded(pitch);

  expect(screen.getByRole("status")).toHaveTextContent("+2");
  await vi.waitFor(() => expect(pitch.setSemitones).toHaveBeenLastCalledWith(2));
});

test("where the pitch shift can't load, says so; the song keeps playing in its key", async () => {
  const { user } = setup();
  vi.mocked(createPitchShift).mockRejectedValue(new Error("no AudioWorklet"));

  await user.click(screen.getByRole("button", { name: "Key up" }));

  expect(screen.getByText("Key change isn't available in this browser.")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Key up" })).not.toBeInTheDocument();
});

test("leaving the song closes its audio graph", async () => {
  const { pitch, view, user } = setup();
  await user.click(screen.getByRole("button", { name: "Key up" }));

  view.unmount();

  await vi.waitFor(() => expect(pitch.close).toHaveBeenCalledOnce());
});

test("the key in the middle resets it to 0; at 0 a click does nothing", async () => {
  const { pitch, user } = setup();
  const reset = screen.getByRole("button", { name: "Reset key" });
  expect(reset).toHaveAttribute("aria-disabled", "true");

  await user.click(screen.getByRole("button", { name: "Key up" }));
  await user.click(screen.getByRole("button", { name: "Key up" }));
  expect(reset).toHaveTextContent("+2");
  await user.click(reset);

  expect(screen.getByRole("status")).toHaveTextContent("0");
  await vi.waitFor(() => expect(pitch.setSemitones).toHaveBeenLastCalledWith(0));
  expect(reset).toHaveAttribute("aria-disabled", "true");
});
