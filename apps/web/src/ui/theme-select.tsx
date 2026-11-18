import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PillSelect } from "../components/pill-select";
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
    <PillSelect
      caption={t("theme.label")}
      icon={<path d={icons[theme]} />}
      value={theme}
      onChange={change}
    >
      {themes.map((value) => (
        <option key={value} value={value}>
          {t(`theme.${value}`)}
        </option>
      ))}
    </PillSelect>
  );
};
