import { useTranslation } from "react-i18next";
import { PopoverButton } from "../components/popover-button";
import { seekStepSeconds } from "./playback-controls";

const keys = [
  ["Space", "playPause"],
  ["← →", "seek"],
  ["↑ ↓", "lines"],
] as const;

/** Lists the player's keys (playback-controls.tsx), in a native popover: Escape and a click outside close it. */
export const ShortcutsButton = () => {
  const { t } = useTranslation();
  return (
    <PopoverButton
      label={t("player.shortcuts.title")}
      icon={
        <>
          <rect x="2.5" y="6" width="19" height="12" rx="2" />
          <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" />
        </>
      }
      // Keys need a keyboard: shown with any fine pointer (also an iPad with a trackpad), not on phones.
      className="hidden any-pointer-fine:grid"
      panelClassName="m-auto backdrop:bg-bg/60"
    >
      <h2 className="mb-3 font-bold">{t("player.shortcuts.title")}</h2>
      <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-sm">
        {keys.map(([key, action]) => (
          <div key={action} className="contents">
            <dt>
              <kbd className="border-2 border-ink bg-bg px-2 py-0.5 font-sans font-bold shadow-hard-sm">
                {key}
              </kbd>
            </dt>
            <dd className="text-ink-muted">
              {t(`player.shortcuts.${action}`, { seconds: seekStepSeconds })}
            </dd>
          </div>
        ))}
      </dl>
    </PopoverButton>
  );
};
