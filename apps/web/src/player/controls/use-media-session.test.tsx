import { render, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { useMediaSession, type MediaInfo } from "./use-media-session";

// jsdom has no Media Session: a fake one records what the hook sets.
const handlers = new Map<MediaSessionAction, MediaSessionActionHandler | null>();
const session = {
  metadata: null as MediaMetadataInit | null,
  setActionHandler: (action: MediaSessionAction, handler: MediaSessionActionHandler | null) =>
    handlers.set(action, handler),
};
vi.stubGlobal(
  "MediaMetadata",
  class {
    constructor(init: MediaMetadataInit) {
      Object.assign(this, init);
    }
  },
);
Object.defineProperty(navigator, "mediaSession", { value: session, configurable: true });
afterEach(() => handlers.clear());

const info: MediaInfo = { title: "Ngã Tư Không Đèn", artist: "Trang", artworkUrl: "cover.jpg" };

const Audio = ({ media }: { media?: MediaInfo }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  useMediaSession(audioRef, media);
  // oxlint-disable-next-line jsx-a11y/media-has-caption -- a test stub, never played
  return <audio ref={audioRef} data-testid="audio" />;
};

test("shows the song and answers the media keys; cleans up on unmount", () => {
  const { unmount } = render(<Audio media={info} />);
  const audio = screen.getByTestId<HTMLAudioElement>("audio");
  Object.defineProperty(audio, "currentTime", { value: 42, writable: true });
  Object.defineProperty(audio, "readyState", {
    value: HTMLMediaElement.HAVE_ENOUGH_DATA,
    writable: true,
  });

  expect(session.metadata).toMatchObject({ title: "Ngã Tư Không Đèn", artist: "Trang" });
  handlers.get("seekbackward")?.({ action: "seekbackward" });
  expect(audio.currentTime).toBe(37);
  handlers.get("seekforward")?.({ action: "seekforward", seekOffset: 10 }); // the OS's own step
  expect(audio.currentTime).toBe(47);
  handlers.get("seekto")?.({ action: "seekto", seekTime: 90 });
  expect(audio.currentTime).toBe(90);
  // D42: while a new sound loads, a seek would be undone: it is ignored.
  Object.defineProperty(audio, "readyState", { value: HTMLMediaElement.HAVE_NOTHING });
  handlers.get("seekto")?.({ action: "seekto", seekTime: 10 });
  expect(audio.currentTime).toBe(90);

  unmount();
  expect(session.metadata).toBeNull();
  expect(handlers.get("seekto")).toBeNull();
});

test("without song info (the admin review player) it sets nothing; info that comes later is shown", () => {
  const { rerender } = render(<Audio />);

  expect(session.metadata).toBeNull();
  expect(handlers.size).toBe(0);

  rerender(<Audio media={info} />); // the song query answers after the player mounted
  expect(session.metadata).toMatchObject({ title: "Ngã Tư Không Đèn" });
});
