import { expect, test, vi } from "vitest";
import { switchSource } from "./switch-source";

const createFakeAudio = ({ paused }: { paused: boolean }) => {
  const audio = Object.assign(new EventTarget(), {
    src: "instrumental.mp3",
    currentTime: 42,
    paused,
    readyState: HTMLMediaElement.HAVE_ENOUGH_DATA as number,
    play: vi.fn(() => Promise.resolve()),
  });
  // Like a browser: a new src starts at 0, with nothing loaded.
  const loadNewSource = () => {
    audio.currentTime = 0;
    audio.readyState = HTMLMediaElement.HAVE_NOTHING;
  };
  const metadataLoaded = () => {
    audio.readyState = HTMLMediaElement.HAVE_METADATA;
    audio.dispatchEvent(new Event("loadedmetadata"));
  };
  return { audio, loadNewSource, metadataLoaded };
};

test("keeps the position and plays again when the new source is ready", () => {
  const { audio, loadNewSource, metadataLoaded } = createFakeAudio({ paused: false });

  expect(switchSource(audio, "original.mp3")).toBe(true);
  expect(audio.src).toBe("original.mp3");

  loadNewSource();
  metadataLoaded();
  expect(audio.currentTime).toBe(42);

  audio.dispatchEvent(new Event("canplay"));
  expect(audio.play).toHaveBeenCalledOnce();
});

test("stays paused when it was paused", () => {
  const { audio, loadNewSource, metadataLoaded } = createFakeAudio({ paused: true });

  switchSource(audio, "original.mp3");
  loadNewSource();
  metadataLoaded();
  audio.dispatchEvent(new Event("canplay"));

  expect(audio.currentTime).toBe(42);
  expect(audio.play).not.toHaveBeenCalled();
});

test("ignores a second switch while the first one is loading", () => {
  const { audio, loadNewSource, metadataLoaded } = createFakeAudio({ paused: false });

  switchSource(audio, "original.mp3");
  loadNewSource();

  expect(switchSource(audio, "vocals.mp3")).toBe(false);
  expect(audio.src).toBe("original.mp3");

  metadataLoaded();
  expect(audio.currentTime).toBe(42);
});
