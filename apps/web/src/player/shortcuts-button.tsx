import { useId } from "react";
import { useTranslation } from "react-i18next";
import { seekStepSeconds } from "./playback-controls";

const keys = [
  ["Space", "playPause"],
  ["← →", "seek"],
  ["↑ ↓", "lines"],
] as const;

/** Lists the player's keys (playback-controls.tsx), in a native popover: Escape and a click outside close it. */
export const ShortcutsButton = () => {
  const { t } = useTranslation();
  const id = useId();
  // Older Safari (< 17) shows a [popover] element all the time and the button does nothing.
  if (!("popover" in HTMLElement.prototype)) return null;
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-label={t("player.shortcuts.title")}
        // After a mouse click the focus leaves, so Space plays the song instead of closing the list.
        onClick={(event) => event.detail > 0 && event.currentTarget.blur()}
        // Keys need a keyboard: shown with any fine pointer (also an iPad with a trackpad), not on phones.
        className="hidden size-10 any-pointer-fine:grid place-items-center rounded-full text-ink/80 transition-colors hover:bg-ink/10 hover:text-ink"
      >
        <svg
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          aria-hidden
        >
          <rect x="2.5" y="6" width="19" height="12" rx="2" />
          <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" />
        </svg>
      </button>
      <div
        id={id}
        popover="auto"
        className="m-auto rounded-2xl border border-line bg-surface p-5 text-ink shadow-2xl backdrop:bg-bg/60"
      >
        <h2 className="mb-3 font-semibold">{t("player.shortcuts.title")}</h2>
        <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-sm">
          {keys.map(([key, action]) => (
            <div key={action} className="contents">
              <dt>
                <kbd className="rounded-md border border-line bg-bg px-2 py-0.5 font-sans">
                  {key}
                </kbd>
              </dt>
              <dd className="text-ink-muted">
                {t(`player.shortcuts.${action}`, { seconds: seekStepSeconds })}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
};
