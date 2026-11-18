import { useState } from "react";
import { useTranslation } from "react-i18next";
import { blurAfterMouseClick, headerIconButton } from "../components/controls";
import { Tooltip } from "../components/tooltip";
import { readTheme, saveTheme, type Theme } from "./theme";

// A screen for "same as the system", a sun, a moon.
const icons: Record<Theme, string> = {
  system: "M4 5h16v11H4zM9 20h6M12 16v4",
  light:
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
  dark: "M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z",
};

// D54: three themes, one button that steps through them (Sam, 2026-11-18).
const next: Record<Theme, Theme> = { system: "light", light: "dark", dark: "system" };

/** The theme as one header button: the icon shows the current theme, a click moves to the next. */
export const ThemeButton = () => {
  const { t } = useTranslation();
  const [theme, setTheme] = useState(readTheme);
  const label = t("theme.current", { theme: t(`theme.${theme}`) });
  return (
    // end: the theme can be the last control on the right (signed out), and a tooltip must not widen the page.
    <Tooltip label={label} align="end">
      <button
        type="button"
        aria-label={label}
        onClick={(event) => {
          // On the player, Space plays after a click here (D52).
          blurAfterMouseClick(event);
          saveTheme(next[theme]);
          setTheme(next[theme]);
        }}
        className={headerIconButton}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d={icons[theme]} />
        </svg>
      </button>
    </Tooltip>
  );
};
