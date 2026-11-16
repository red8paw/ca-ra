import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useRef } from "react";
import { expect, onTestFinished, test, vi } from "vitest";
import { PlaybackControls } from "./playback-controls";

// Lines start at 10, 40 and 50 s; the tests start at 42 s, in the second line.
const lines = [{ start: 10 }, { start: 40 }, { start: 50 }];

const Controls = () => {
  const audioRef = useRef<HTMLAudioElement>(null);
  return (
    <>
      {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- a test stub, never played */}
      <audio ref={audioRef} data-testid="audio" />
      <PlaybackControls audioRef={audioRef} lines={lines} />
    </>
  );
};

/** jsdom's <audio> plays nothing: set what a real one would report. */
const report = (audio: HTMLElement, state: { currentTime?: number; readyState?: number }) => {
  for (const [key, value] of Object.entries(state)) {
    Object.defineProperty(audio, key, { value, configurable: true, writable: true });
  }
};

test("shows the audio's time and duration, and keeps the last time while a new source loads (D42)", () => {
  render(<Controls />);
  const audio = screen.getByTestId("audio");
  const slider = screen.getByRole("slider", { name: "Position" });

  Object.defineProperty(audio, "duration", { value: 217.6, configurable: true });
  fireEvent.durationChange(audio);
  report(audio, { currentTime: 42, readyState: HTMLMediaElement.HAVE_ENOUGH_DATA });
  fireEvent.timeUpdate(audio);
  expect(slider).toHaveValue("42");
  expect(screen.getByText("0:42")).toBeInTheDocument();
  expect(screen.getByText("3:37")).toBeInTheDocument();

  // A new source: no data yet, currentTime reads 0.
  report(audio, { currentTime: 0, readyState: HTMLMediaElement.HAVE_NOTHING });
  fireEvent.timeUpdate(audio);
  expect(slider).toHaveValue("42");
});

test("the button follows the audio: Pause while playing, Play after pause or a new source", () => {
  render(<Controls />);
  const audio = screen.getByTestId("audio");

  fireEvent.play(audio);
  expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
  fireEvent.pause(audio);
  expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();

  fireEvent.play(audio);
  fireEvent.emptied(audio); // a new src pauses without a `pause` event
  expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
});

test("a failed audio load shows a message; Try again reloads the page; a later good load hides it", async () => {
  const reload = vi.fn();
  vi.stubGlobal("location", { reload });
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  render(<Controls />);
  const audio = screen.getByTestId("audio");

  fireEvent.error(audio);
  expect(screen.getByRole("alert")).toHaveTextContent("Could not load the audio.");
  expect(screen.queryByRole("button", { name: "Play" })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(reload).toHaveBeenCalledOnce();

  fireEvent.canPlay(audio); // a sound switch loaded (D42)
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
});

const KeysPage = () => (
  <>
    <Controls />
    <input aria-label="Search" />
  </>
);

/** Presses `key` on `target` and says what the player did. */
const press = (target: (audio: HTMLAudioElement) => Element, key: string, init = {}, now = 42) => {
  render(<KeysPage />);
  const audio = screen.getByTestId<HTMLAudioElement>("audio");
  const play = vi.fn(() => Promise.resolve());
  Object.defineProperty(audio, "play", { value: play, configurable: true });
  report(audio, { currentTime: now, readyState: HTMLMediaElement.HAVE_ENOUGH_DATA });
  fireEvent.keyDown(target(audio), { key, ...init });
  return play.mock.calls.length > 0
    ? "play"
    : audio.currentTime === now
      ? "nothing"
      : `seek to ${audio.currentTime}`;
};

test.each([
  ["button", "Play", "Try again"], // Play is removed: focus moves to Try again, not to the page
  ["textbox", "Search", "Search"], // never taken from another control
] as const)("with focus on the %s %j, a failed load leaves focus on %j", (role, name, expected) => {
  render(<KeysPage />);
  screen.getByRole(role, { name }).focus();
  fireEvent.error(screen.getByTestId("audio"));
  expect(document.activeElement).toHaveAccessibleName(expected);
});

test("a re-render while the error shows doesn't take focus again", () => {
  const { rerender } = render(<KeysPage />);
  screen.getByRole("button", { name: "Play" }).focus();
  fireEvent.error(screen.getByTestId("audio"));
  // A mouse click on a sound button blurs it (blurAfterMouseClick), then the player re-renders.
  screen.getByRole("button", { name: "Try again" }).blur();
  rerender(<KeysPage />);
  expect(document.activeElement).toBe(document.body);
});

const page = () => document.body;
const playButton = () => screen.getByRole("button", { name: "Play" });
const slider = () => screen.getByRole("slider", { name: "Position" });
const search = () => screen.getByRole("textbox", { name: "Search" });

test.each([
  ["the page", page, " ", {}, "play"],
  ["the page", page, "ArrowRight", {}, "seek to 47"],
  ["the page", page, "ArrowLeft", {}, "seek to 37"],
  ["the page", page, "ArrowUp", {}, "seek to 10"], // the line before
  ["the page", page, "ArrowDown", {}, "seek to 50"], // the next line
  ["the slider", slider, "ArrowUp", {}, "nothing"],
  ["the Play button", playButton, "ArrowRight", {}, "seek to 47"], // after a click, focus stays on it
  ["the Play button", playButton, " ", {}, "nothing"], // Space clicks the button itself
  ["the slider", slider, " ", {}, "play"],
  ["the slider", slider, "ArrowRight", {}, "nothing"], // the slider moves itself
  ["a text field", search, " ", {}, "nothing"],
  ["a text field", search, "ArrowLeft", {}, "nothing"],
  ["the page", page, " ", { repeat: true }, "nothing"], // a held Space
  ["the page", page, " ", { shiftKey: true }, "nothing"], // Shift+Space scrolls up
  ["the page", page, "ArrowRight", { metaKey: true }, "nothing"],
])("on %s, %j %j → %s", (_name, target, key, init, expected) => {
  expect(press(target, key, init)).toBe(expected);
});

test.each([
  [5, "ArrowUp", "seek to 0"], // before the first line: back to the start, not forward
  [12, "ArrowUp", "seek to 0"], // in the first line
  [5, "ArrowDown", "seek to 10"],
  [55, "ArrowDown", "nothing"], // the last line has no next one
])("at %s s, %s → %s", (now, key, expected) => {
  expect(press(page, key, {}, now)).toBe(expected);
});
