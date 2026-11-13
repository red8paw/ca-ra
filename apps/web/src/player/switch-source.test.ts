import { expect, test, vi } from "vitest";
import { switchSource } from "./switch-source";

const createFakeAudio = ({ paused }: { paused: boolean }) =>
  Object.assign(new EventTarget(), {
    src: "instrumental.mp3",
    currentTime: 42,
    paused,
    play: vi.fn(() => Promise.resolve()),
  });

test("keeps the position and plays again when the new source is ready", () => {
  const audio = createFakeAudio({ paused: false });

  switchSource(audio, "original.mp3");
  expect(audio.src).toBe("original.mp3");

  audio.currentTime = 0; // a new src starts at 0
  audio.dispatchEvent(new Event("loadedmetadata"));
  expect(audio.currentTime).toBe(42);

  audio.dispatchEvent(new Event("canplay"));
  expect(audio.play).toHaveBeenCalledOnce();
});

test("stays paused when it was paused", () => {
  const audio = createFakeAudio({ paused: true });

  switchSource(audio, "original.mp3");
  audio.dispatchEvent(new Event("loadedmetadata"));
  audio.dispatchEvent(new Event("canplay"));

  expect(audio.currentTime).toBe(42);
  expect(audio.play).not.toHaveBeenCalled();
});
