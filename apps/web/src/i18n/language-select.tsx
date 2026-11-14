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
    <label className="relative flex items-center text-sm">
      {/* The select shows a language name and a globe: the label is for screen readers only. */}
      <span className="sr-only">{t("language.label")}</span>
      <svg
        viewBox="0 0 24 24"
        className="pointer-events-none absolute left-2.5 size-4 text-ink-muted"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
      </svg>
      <select
        value={i18n.resolvedLanguage}
        onChange={(e) => change(e.target.value)}
        // The transparent border shows in forced colors (Windows high contrast), where the background goes.
        className="h-9 cursor-pointer appearance-none rounded-full border border-transparent bg-ink/10 pr-3 pl-8 text-ink transition-colors hover:bg-ink/15"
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
