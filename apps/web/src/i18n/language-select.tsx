import { useTranslation } from "react-i18next";
import { isUiLanguage, saveLanguage, uiLanguages, type UiLanguage } from "./language";

// Each language is named in itself, so a reader can find their own.
const names: Record<UiLanguage, string> = { en: "English", vi: "Tiếng Việt" };

export const LanguageSelect = () => {
  const { t, i18n } = useTranslation();

  const change = (value: string) => {
    if (!isUiLanguage(value)) return;
    saveLanguage(value);
    void i18n.changeLanguage(value);
  };

  return (
    <label className="flex items-center gap-2 text-sm text-ink-muted">
      {/* The select shows a language name: the label is clear enough for screen readers only on phones. */}
      <span className="sr-only sm:not-sr-only">{t("language.label")}</span>
      <select
        value={i18n.resolvedLanguage}
        onChange={(e) => change(e.target.value)}
        className="rounded border border-line bg-surface px-2 py-1 text-ink"
      >
        {uiLanguages.map((language) => (
          <option key={language} value={language} lang={language}>
            {names[language]}
          </option>
        ))}
      </select>
    </label>
  );
};
