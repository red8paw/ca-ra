import { useTranslation } from "react-i18next";
import { saveLanguage, uiLanguages, type UiLanguage } from "./language";

// Each language is named in itself, so a reader can find their own.
const names: Record<UiLanguage, string> = { en: "English", vi: "Tiếng Việt" };

export const LanguageSelect = () => {
  const { t, i18n } = useTranslation();

  const change = (value: string) => {
    const language = uiLanguages.find((l) => l === value);
    if (!language) return;
    saveLanguage(language);
    void i18n.changeLanguage(language);
  };

  return (
    <label className="flex items-center gap-2 text-sm text-ink-muted">
      {t("language.label")}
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
