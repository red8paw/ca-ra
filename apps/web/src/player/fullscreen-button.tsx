import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

/** Full screen for singing in front of a TV. Hidden where the browser can't (iPhone Safari). */
export const FullscreenButton = () => {
  const { t } = useTranslation();
  // Full screen outlives a song change: start from the page's real state.
  const [fullscreen, setFullscreen] = useState(() => document.fullscreenElement !== null);

  useEffect(() => {
    const update = () => setFullscreen(document.fullscreenElement !== null);
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);

  if (!document.fullscreenEnabled) return null;
  const toggle = () =>
    // A refused request (no user gesture, a policy) leaves the page as it is.
    (fullscreen ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(
      () => {},
    );

  return (
    <button
      type="button"
      aria-label={t("player.fullscreen")}
      aria-pressed={fullscreen}
      onClick={(event) => {
        // After a mouse click the focus leaves, so the next Space plays the song (the player's key),
        // not this button. A keyboard press (detail 0) keeps the focus where the user put it.
        if (event.detail > 0) event.currentTarget.blur();
        void toggle();
      }}
      className="grid size-10 place-items-center rounded-full text-ink/80 transition-colors hover:bg-ink/10 hover:text-ink"
    >
      <svg
        viewBox="0 0 24 24"
        className="size-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        {fullscreen ? (
          <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
        ) : (
          <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
        )}
      </svg>
    </button>
  );
};
