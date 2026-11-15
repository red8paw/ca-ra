export const themes = ["system", "light", "dark"] as const;
export type Theme = (typeof themes)[number];

// public/theme.js reads the same key before the first paint (D54).
const storageKey = "ca-ra.theme";

export const isTheme = (value: unknown): value is Theme => themes.some((t) => t === value);

// localStorage throws when storage is blocked (some private modes): then the system theme, not kept.
export const readTheme = (): Theme => {
  try {
    const saved = localStorage.getItem(storageKey);
    return isTheme(saved) ? saved : "system";
  } catch {
    return "system";
  }
};

/** Sets `<html data-theme>` (index.css picks the colour scheme from it) and keeps the choice. */
export const saveTheme = (theme: Theme) => {
  const root = document.documentElement;
  if (theme === "system") delete root.dataset.theme;
  else root.dataset.theme = theme;
  try {
    localStorage.setItem(storageKey, theme);
  } catch {
    // Not kept; the page still switches.
  }
};

/**
 * theme.js marks `<html>` dark on a direct song link, before React (D54). The page React shows takes over: the
 * player marks itself, anything else (sign-in, "not found") follows the theme.
 */
export const clearBootDarkMark = () => {
  delete document.documentElement.dataset.alwaysDark;
};
