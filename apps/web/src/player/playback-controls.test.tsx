import { fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { expect, test, vi } from "vitest";
import { PlaybackControls } from "./playback-controls";

const Controls = () => {
  const audioRef = useRef<HTMLAudioElement>(null);
  return (
    <>
      {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- a test stub, never played */}
      <audio ref={audioRef} data-testid="audio" />
      <PlaybackControls audioRef={audioRef} />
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

test("keys: Space plays / pauses, ← / → seek 5 s; not when the key is for a button", () => {
  render(<Controls />);
  const audio = screen.getByTestId<HTMLAudioElement>("audio");
  const play = vi.fn(() => Promise.resolve());
  Object.defineProperty(audio, "play", { value: play, configurable: true });
  report(audio, { currentTime: 42, readyState: HTMLMediaElement.HAVE_ENOUGH_DATA });

  fireEvent.keyDown(document.body, { key: " " });
  expect(play).toHaveBeenCalledOnce();

  fireEvent.keyDown(document.body, { key: "ArrowRight" });
  expect(audio.currentTime).toBe(47);
  fireEvent.keyDown(document.body, { key: "ArrowLeft" });
  fireEvent.keyDown(document.body, { key: "ArrowLeft" });
  expect(audio.currentTime).toBe(37);

  // Space on a focused button clicks that button instead.
  fireEvent.keyDown(screen.getByRole("button", { name: "Play" }), { key: " " });
  expect(play).toHaveBeenCalledOnce();
});
