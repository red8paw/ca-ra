import { useId, useRef } from "react";
import { useTranslation } from "react-i18next";
import { SignOutButton } from "../auth/auth-gate";
import { LanguageSelect } from "../i18n/language-select";
import { iconButton } from "./controls";
import { ThemeSelect } from "./theme-select";

/**
 * Language, theme and sign out behind one header button, so the header is one row on a phone. A native popover:
 * Escape and a click outside close it. Without popover support (Safari < 17) the controls sit in the header.
 */
export const SettingsMenu = () => {
  const { t } = useTranslation();
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const items = (
    <>
      <LanguageSelect />
      <ThemeSelect />
      <SignOutButton />
    </>
  );
  if (!("popover" in HTMLElement.prototype)) {
    return <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-2">{items}</div>;
  }
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        popoverTarget={id}
        aria-label={t("settings.title")}
        className={iconButton}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" />
          <circle cx="16" cy="6" r="2" />
          <circle cx="10" cy="12" r="2" />
          <circle cx="18" cy="18" r="2" />
        </svg>
      </button>
      <div
        id={id}
        popover="auto"
        // Under the button, its right edge on the button's (CSS anchor positioning isn't in every browser yet).
        onBeforeToggle={(event) => {
          const button = buttonRef.current;
          if (event.newState !== "open" || !button) return;
          const box = button.getBoundingClientRect();
          event.currentTarget.style.top = `${box.bottom + 8}px`;
          event.currentTarget.style.right = `${document.documentElement.clientWidth - box.right}px`;
        }}
        className="inset-auto m-0 w-64 gap-2 rounded-2xl border border-line bg-surface p-3 text-sm text-ink shadow-2xl open:grid"
      >
        <h2 className="px-1 pb-1 font-semibold">{t("settings.title")}</h2>
        {items}
      </div>
    </>
  );
};
