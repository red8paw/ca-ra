type Media = Pick<
  HTMLMediaElement,
  "src" | "currentTime" | "paused" | "play" | "readyState" | "error"
> &
  EventTarget;

/**
 * D42: plays another file from the same position. Same element, so iOS Safari still allows `play()`.
 * Returns false, and does nothing, while a file is still loading: its `currentTime` reads 0 then,
 * so a second switch would restart the song. After a failed load it switches again (from 0: the
 * position was lost with the failed file), so the user isn't stuck.
 */
export const switchSource = (audio: Media, src: string): boolean => {
  if (audio.readyState === HTMLMediaElement.HAVE_NOTHING && !audio.error) return false;
  const time = audio.currentTime;
  const wasPlaying = !audio.paused;
  audio.src = src;
  // Some browsers ignore `currentTime` until the new file's metadata is loaded.
  audio.addEventListener("loadedmetadata", () => (audio.currentTime = time), { once: true });
  // At once, not on `canplay`: the element waits for the data, and a pause meanwhile (Pause, the lock screen) wins.
  // If the browser blocks it, the audio controls show "paused" and the user presses play.
  if (wasPlaying) audio.play().catch(() => {});
  return true;
};

/**
 * Moves the song to `seconds` (not below 0; the browser stops at the end). Not while a new file loads (D42):
 * switchSource puts the old time back on `loadedmetadata`, so the seek would be lost. Returns whether it seeked.
 */
export const seek = (audio: HTMLMediaElement, seconds: number): boolean => {
  if (audio.readyState === HTMLMediaElement.HAVE_NOTHING) return false;
  audio.currentTime = Math.max(0, seconds);
  return true;
};
