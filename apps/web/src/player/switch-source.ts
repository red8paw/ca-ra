type Media = Pick<HTMLMediaElement, "src" | "currentTime" | "paused" | "play"> & EventTarget;

/**
 * D42: plays another file from the same position. Same element, so iOS Safari still allows `play()`.
 * The lyrics canvas reads `currentTime`, so it waits while the new file loads.
 */
export const switchSource = (audio: Media, src: string) => {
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
};
