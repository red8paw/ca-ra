import { lyricsAligns } from "@ca-ra/lyrics-core/layout";
import { useId, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { blurAfterMouseClick, chip, iconButton } from "../ui/controls";
import {
  changeKaraokeSettings,
  defaultKaraokeSettings,
  lyricsSizes,
  motions,
  sungColors,
  useKaraokeSettings,
} from "./karaoke-settings";
import { fonts, lyricsFonts } from "./lyrics-fonts";

// The size choices are an "A" in growing sizes; each has its name for screen readers.
const sizeGlyphs = { s: "text-xs", m: "text-sm", l: "text-base", xl: "text-lg" } as const;
const swatches = { white: "bg-ink", cream: "bg-[#fff6d5]", accent: "bg-accent" } as const;

/** One row of choices for one setting, as pressed buttons (like the sound switch). */
const Choices = <V extends string>({
  title,
  values,
  current,
  choose,
  label,
}: {
  title: string;
  values: readonly V[];
  current: V;
  choose: (value: V) => void;
  label: (value: V) => ReactNode;
}) => (
  <fieldset>
    <legend className="mb-2 text-sm text-ink-muted">{title}</legend>
    <div className="flex flex-wrap gap-1 rounded-full bg-ink/10 p-1">
      {values.map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={current === value}
          onClick={(event) => {
            // Space plays the song after a click, as on the other player buttons (D52).
            blurAfterMouseClick(event);
            choose(value);
          }}
          className={`${chip} flex flex-1 items-center justify-center gap-1.5`}
        >
          {label(value)}
        </button>
      ))}
    </div>
  </fieldset>
);

/** Lyrics font, size, alignment, sung colour and background motion (D55), in a native popover. */
export const KaraokeSettingsButton = () => {
  const { t } = useTranslation();
  const id = useId();
  const settings = useKaraokeSettings();
  // Older Safari (< 17) shows a [popover] element all the time and the button does nothing.
  if (!("popover" in HTMLElement.prototype)) return null;
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-label={t("player.settings.title")}
        onClick={blurAfterMouseClick}
        className={iconButton}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M3 19 8.5 5 14 19M5 14h7M15.5 19l3.25-8L22 19M16.5 16.5h4.5" />
        </svg>
      </button>
      {/* No backdrop, and at the bottom corner: the lyrics change live next to it. */}
      <div
        id={id}
        popover="auto"
        className="inset-auto right-4 bottom-4 left-4 m-0 max-h-[calc(100dvh-2rem)] w-auto overflow-y-auto open:grid gap-4 rounded-2xl border border-line bg-surface p-5 text-ink shadow-2xl sm:left-auto sm:w-96"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">{t("player.settings.title")}</h2>
          {/* Shown only when something changed: nothing to reset otherwise. */}
          {JSON.stringify(settings) !== JSON.stringify(defaultKaraokeSettings) && (
            <button
              type="button"
              onClick={(event) => {
                blurAfterMouseClick(event);
                changeKaraokeSettings(defaultKaraokeSettings);
              }}
              className="rounded-full px-2 py-1 text-sm text-ink-muted transition-colors hover:bg-ink/10 hover:text-ink"
            >
              {t("player.settings.reset")}
            </button>
          )}
        </div>
        <label className="grid gap-2 text-sm text-ink-muted">
          {t("player.settings.font.title")}
          <select
            value={settings.font}
            onChange={(e) => {
              const font = lyricsFonts.find((f) => f === e.target.value);
              if (font) changeKaraokeSettings({ font });
            }}
            className="h-10 cursor-pointer rounded-full border border-line bg-bg px-4 text-base text-ink"
          >
            {lyricsFonts.map((font) => (
              <option key={font} value={font}>
                {font === "system" ? t("player.settings.font.system") : fonts[font].name}
              </option>
            ))}
          </select>
        </label>
        <Choices
          title={t("player.settings.size.title")}
          values={lyricsSizes}
          current={settings.size}
          choose={(size) => changeKaraokeSettings({ size })}
          label={(size) => (
            <>
              <span aria-hidden className={`font-bold ${sizeGlyphs[size]}`}>
                A
              </span>
              <span className="sr-only">{t(`player.settings.size.${size}`)}</span>
            </>
          )}
        />
        <Choices
          title={t("player.settings.align.title")}
          values={lyricsAligns}
          current={settings.align}
          choose={(align) => changeKaraokeSettings({ align })}
          label={(align) => t(`player.settings.align.${align}`)}
        />
        <Choices
          title={t("player.settings.sungColor.title")}
          values={sungColors}
          current={settings.sungColor}
          choose={(sungColor) => changeKaraokeSettings({ sungColor })}
          label={(color) => (
            <>
              <span
                aria-hidden
                className={`size-3 rounded-full ring-1 ring-current/40 ${swatches[color]}`}
              />
              {t(`player.settings.sungColor.${color}`)}
            </>
          )}
        />
        <Choices
          title={t("player.settings.motion.title")}
          values={motions}
          current={settings.motion}
          choose={(motion) => changeKaraokeSettings({ motion })}
          label={(motion) => t(`player.settings.motion.${motion}`)}
        />
      </div>
    </>
  );
};
