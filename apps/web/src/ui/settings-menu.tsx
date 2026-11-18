import { useEffect, useId, useRef } from "react";
import { useTranslation } from "react-i18next";
import { SignOutButton } from "../auth/auth-gate";
import { useProfile } from "../auth/use-profile";
import { LanguageSelect } from "../i18n/language-select";
import { blurAfterMouseClick, iconButton } from "../components/controls";
import { ThemeSelect } from "./theme-select";

/**
 * Language, theme and sign out behind one header button, so the header is one row on a phone. A native popover:
 * Escape and a click outside close it. (Browsers without popovers also lack `light-dark()`, D54: not served.)
 */
export const SettingsMenu = () => {
  const { t } = useTranslation();
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  // Signed out: the sign-in page takes over, so the menu closes. Not on the Sign out click itself: a failed
  // sign-out shows its error in the menu.
  const signedIn = Boolean(useProfile().data);
  useEffect(() => {
    const menu = menuRef.current;
    if (!signedIn && menu?.matches(":popover-open")) menu.hidePopover();
  }, [signedIn]);
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        popoverTarget={id}
        aria-label={t("settings.title")}
        // On the player, Space plays after a click here (D52).
        onClick={blurAfterMouseClick}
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
        ref={menuRef}
        id={id}
        popover="auto"
        // Under the button, its right edge on the button's (CSS anchor positioning isn't in every browser yet).
        // Absolute in the top layer: it scrolls with the page, like the button. A resize moves the button: close.
        onBeforeToggle={(event) => {
          const menu = event.currentTarget;
          const button = buttonRef.current;
          if (event.newState !== "open" || !button) return;
          const box = button.getBoundingClientRect();
          menu.style.top = `${box.bottom + scrollY + 8}px`;
          menu.style.right = `${document.documentElement.clientWidth - box.right}px`;
          addEventListener("resize", () => menu.matches(":popover-open") && menu.hidePopover(), {
            once: true,
          });
        }}
        className="absolute inset-auto m-0 w-64 gap-2 rounded-2xl border border-line bg-surface p-3 text-sm text-ink shadow-2xl open:grid"
      >
        <h2 className="px-1 pb-1 font-semibold">{t("settings.title")}</h2>
        <LanguageSelect />
        <ThemeSelect />
        <SignOutButton />
      </div>
    </>
  );
};
