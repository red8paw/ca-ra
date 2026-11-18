import { useTranslation } from "react-i18next";
import { blurAfterMouseClick } from "../components/controls";
import { Tooltip } from "../components/tooltip";
import { saveLanguage, uiLanguages, type UiLanguage } from "./language";

// Each language is named in itself, so a reader can find their own.
const names: Record<UiLanguage, string> = { en: "English", vi: "Tiếng Việt" };

/**
 * The UI language as two codes in the header, the current one filled: both choices in sight, one tap. Codes, not
 * flags: a flag is a country, and English has many. The full name is read out after the code.
 */
export const LanguageSwitch = () => {
  const { t, i18n } = useTranslation();
  return (
    <Tooltip label={t("language.label")}>
      <fieldset className="flex h-10 gap-0.5 border-2 border-ink bg-surface p-0.5 shadow-hard-sm">
        <legend className="sr-only">{t("language.label")}</legend>
        {uiLanguages.map((language) => (
          <button
            key={language}
            type="button"
            lang={language}
            aria-pressed={i18n.resolvedLanguage === language}
            onClick={(event) => {
              // On the player, Space plays after a click here (D52).
              blurAfterMouseClick(event);
              saveLanguage(language);
              void i18n.changeLanguage(language);
            }}
            // The transparent outline shows only in forced colours, where the fill goes (like `chip`).
            className="min-w-8 px-1.5 text-sm font-bold text-ink-muted uppercase transition-colors not-aria-pressed:hover:bg-ink/10 not-aria-pressed:hover:text-ink aria-pressed:bg-ink aria-pressed:text-bg aria-pressed:not-focus-visible:outline aria-pressed:not-focus-visible:-outline-offset-2 aria-pressed:not-focus-visible:outline-transparent"
          >
            {language}
            <span className="sr-only"> {names[language]}</span>
          </button>
        ))}
      </fieldset>
    </Tooltip>
  );
};
