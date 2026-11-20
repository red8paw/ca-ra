import { useTranslation } from "react-i18next";
import { cornerPanel, PopoverButton } from "../../components/popover-button";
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
      panelClassName={cornerPanel}
    >
      <h2 className="font-bold">{t("player.shortcuts.title")}</h2>
      {/* D66: thick frames and hard shadows need more room around them than thin lines. */}
      <dl className="grid grid-cols-[auto_1fr] items-center gap-x-5 gap-y-4 text-sm">
        {keys.map(([key, action]) => (
          <div key={action} className="contents">
            <dt>
              <kbd className="inline-block min-w-16 border-2 border-ink bg-bg px-2.5 py-1 text-center font-sans font-bold shadow-hard-sm">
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
