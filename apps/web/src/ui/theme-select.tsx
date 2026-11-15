import { useState } from "react";
import { useTranslation } from "react-i18next";
import { pillSelect } from "./controls";
import { isTheme, readTheme, saveTheme, themes, type Theme } from "./theme";

// Sun, moon, and a screen for "same as the system".
const icons: Record<Theme, string> = {
  system: "M4 5h16v11H4zM9 20h6M12 16v4",
  light:
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
  dark: "M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z",
};

export const ThemeSelect = () => {
  const { t } = useTranslation();
  const [theme, setTheme] = useState(readTheme);

  const change = (value: string) => {
    if (!isTheme(value)) return;
    saveTheme(value);
    setTheme(value);
  };

  return (
    // A caption over the select: in the settings menu, "System" alone would not say what it is about.
    <label className="grid gap-1 text-sm">
      <span className="px-1 text-xs text-ink-muted">{t("theme.label")}</span>
      <span className="relative flex items-center">
        <svg
          viewBox="0 0 24 24"
          className="pointer-events-none absolute left-2.5 size-4 text-ink-muted"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d={icons[theme]} />
        </svg>
        <select value={theme} onChange={(e) => change(e.target.value)} className={pillSelect}>
          {themes.map((value) => (
            <option key={value} value={value}>
              {t(`theme.${value}`)}
            </option>
          ))}
        </select>
      </span>
    </label>
  );
};
