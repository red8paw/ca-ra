export const uiLanguages = ["en", "vi"] as const;
export type UiLanguage = (typeof uiLanguages)[number];

const storageKey = "ca-ra.language";

export const isUiLanguage = (value: unknown): value is UiLanguage =>
  uiLanguages.some((l) => l === value);

/** The saved choice wins, then the browser's languages in order ("vi-VN" → "vi"), then English. */
export const pickLanguage = (
  saved: string | null,
  browserLanguages: readonly string[],
): UiLanguage => {
  for (const tag of [saved, ...browserLanguages]) {
    const base = tag?.split("-")[0]?.toLowerCase();
    if (isUiLanguage(base)) return base;
  }
  return "en";
};

// localStorage throws when storage is blocked (some private modes); the choice is then not kept.
export const readSavedLanguage = (): string | null => {
  try {
    return localStorage.getItem(storageKey);
  } catch {
    return null;
  }
};

export const saveLanguage = (language: UiLanguage) => {
  try {
    localStorage.setItem(storageKey, language);
  } catch {
    // Not kept; the UI still switches.
  }
};
