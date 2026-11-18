import { useTranslation } from "react-i18next";
import { blurAfterMouseClick, segment, segmentGroup } from "../components/controls";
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
      <fieldset className={segmentGroup}>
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
            className={`${segment} uppercase`}
          >
            {language}
            <span className="sr-only"> {names[language]}</span>
          </button>
        ))}
      </fieldset>
    </Tooltip>
  );
};
