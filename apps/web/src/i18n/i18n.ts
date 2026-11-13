import { createInstance } from "i18next";
import { initReactI18next } from "react-i18next";
import { en } from "./en";
import { pickLanguage, readSavedLanguage } from "./language";
import { vi } from "./vi";

declare module "i18next" {
  // oxlint-disable-next-line typescript/consistent-type-definitions -- declaration merging
  interface CustomTypeOptions {
    resources: { translation: typeof en };
  }
}

export const i18n = createInstance();

// Screen readers and the browser's spell check read the page language from <html lang>.
i18n.on("languageChanged", (language) => {
  document.documentElement.lang = language;
});

// The catalogs are bundled, so `initAsync: false` finishes init before the first render.
void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, vi: { translation: vi } },
  lng: pickLanguage(readSavedLanguage(), navigator.languages),
  fallbackLng: "en",
  initAsync: false,
  // React already escapes text, so i18next must not escape it again.
  interpolation: { escapeValue: false },
});
