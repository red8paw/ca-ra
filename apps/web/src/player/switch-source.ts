type Media = Pick<HTMLMediaElement, "src" | "currentTime" | "paused" | "play" | "readyState"> &
  EventTarget;

/**
 * D42: plays another file from the same position. Same element, so iOS Safari still allows `play()`.
 * Returns false, and does nothing, while a file is still loading: its `currentTime` reads 0 then,
 * so a second switch would restart the song.
 */
export const switchSource = (audio: Media, src: string): boolean => {
  if (audio.readyState === HTMLMediaElement.HAVE_NOTHING) return false;
  const time = audio.currentTime;
  const wasPlaying = !audio.paused;
  audio.src = src;
  // Some browsers ignore `currentTime` until the new file's metadata is loaded.
  audio.addEventListener("loadedmetadata", () => (audio.currentTime = time), { once: true });
  if (wasPlaying) {
    audio.addEventListener(
      "canplay",
      () => {
        // If the browser blocks it, the audio controls show "paused" and the user presses play.
        audio.play().catch(() => {});
      },
      { once: true },
    );
  }
  return true;
};
