import { lyricsAligns } from "@ca-ra/lyrics-core/layout";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { blurAfterMouseClick, field, segment, segmentGroup } from "../../components/controls";
import { cornerPanel, PopoverButton } from "../../components/popover-button";
import {
  changeKaraokeSettings,
  defaultKaraokeSettings,
  leads,
  lyricsSizes,
  motions,
  sungColors,
  useKaraokeSettings,
} from "./karaoke-settings";
import { fonts, lyricsFonts } from "../lyrics/lyrics-fonts";

// The size choices are an "A" in growing sizes; each has its name for screen readers.
const sizeGlyphs = { s: "text-xs", m: "text-sm", l: "text-base", xl: "text-lg" } as const;
const swatches = { white: "bg-ink", teal: "bg-lyrics-teal", accent: "bg-accent" } as const;
// The leads are stored in ms; people see words, with the default as Normal.
const leadNames = { 0: "off", 100: "less", 200: "normal", 400: "more" } as const;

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
    <legend className="mb-3 text-sm font-medium text-ink-muted">{title}</legend>
    <div className={segmentGroup}>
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
          className={`${segment} flex-1 grid-flow-col gap-1.5`}
        >
          {label(value)}
        </button>
      ))}
    </div>
  </fieldset>
);

/** Lyrics font, size, alignment, sung colour (D55), highlight lead (D41) and background motion (D72), in a native popover. */
export const KaraokeSettingsButton = () => {
  const { t } = useTranslation();
  const settings = useKaraokeSettings();
  return (
    <PopoverButton
      label={t("player.settings.title")}
      icon={<path d="M3 19 8.5 5 14 19M5 14h7M15.5 19l3.25-8L22 19M16.5 16.5h4.5" />}
      panelClassName={cornerPanel}
    >
      <div className="flex items-center justify-between">
        <h2 className="font-bold">{t("player.settings.title")}</h2>
        {/* Shown only when something changed: nothing to reset otherwise. */}
        {JSON.stringify(settings) !== JSON.stringify(defaultKaraokeSettings) && (
          <button
            type="button"
            onClick={(event) => {
              blurAfterMouseClick(event);
              changeKaraokeSettings(defaultKaraokeSettings);
            }}
            className="px-2 py-1 text-sm font-bold text-ink-muted transition-colors hover:bg-ink/10 hover:text-ink"
          >
            {t("player.settings.reset")}
          </button>
        )}
      </div>
      <label className="grid gap-3 text-sm font-medium text-ink-muted">
        {t("player.settings.font.title")}
        <select
          value={settings.font}
          onChange={(e) => {
            const font = lyricsFonts.find((f) => f === e.target.value);
            if (font) changeKaraokeSettings({ font });
          }}
          className={`${field} cursor-pointer`}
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
              className={`size-3 rounded-full border border-current ${swatches[color]}`}
            />
            {t(`player.settings.sungColor.${color}`)}
          </>
        )}
      />
      {/* D41: a singer reacts to the highlight late, so it can run ahead of the voice. */}
      <Choices
        title={t("player.settings.lead.title")}
        values={leads}
        current={settings.lead}
        choose={(lead) => changeKaraokeSettings({ lead })}
        label={(lead) => t(`player.settings.lead.${leadNames[lead]}`)}
      />
      {/* D72: the pause control for the drifting background (WCAG 2.2.2). */}
      <Choices
        title={t("player.settings.motion.title")}
        values={motions}
        current={settings.motion}
        choose={(motion) => changeKaraokeSettings({ motion })}
        label={(motion) => t(`player.settings.motion.${motion}`)}
      />
    </PopoverButton>
  );
};
