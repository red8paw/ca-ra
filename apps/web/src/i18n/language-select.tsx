import { useTranslation } from "react-i18next";
import { PillSelect } from "../components/pill-select";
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
    <PillSelect
      caption={t("language.label")}
      icon={
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
        </>
      }
      value={i18n.resolvedLanguage}
      onChange={change}
    >
      {uiLanguages.map((language) => (
        <option key={language} value={language} lang={language}>
          {names[language]}
        </option>
      ))}
    </PillSelect>
  );
};
