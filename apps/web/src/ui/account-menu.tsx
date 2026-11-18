import { useId, useRef } from "react";
import { useTranslation } from "react-i18next";
import { AdminLink } from "../admin/admin-gate";
import { SignOutButton } from "../auth/auth-gate";
import { useProfile } from "../auth/use-profile";
import { blurAfterMouseClick, headerIconButton } from "../components/controls";
import { Tooltip } from "../components/tooltip";

/**
 * Signed in: Admin (for admins) and Sign out behind one header button. A native popover: Escape and a click outside
 * close it. (Browsers without popovers also lack `light-dark()`, D54: not served.)
 */
export const AccountMenu = () => {
  const { t } = useTranslation();
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  // Signed out, the menu leaves the page, which closes it. A failed sign-out keeps it open with the error.
  const profile = useProfile();
  if (!profile.data) return null;
  return (
    <>
      {/* end: the last control on the right; a tooltip must not widen the page. */}
      <Tooltip label={t("account.title")} align="end">
        <button
          ref={buttonRef}
          type="button"
          popoverTarget={id}
          aria-label={t("account.title")}
          // On the player, Space plays after a click here (D52).
          onClick={blurAfterMouseClick}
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
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
          </svg>
        </button>
      </Tooltip>
      <div
        id={id}
        popover="auto"
        // Under the button, its right edge on the button's (CSS anchor positioning isn't in every browser yet).
        // Absolute in the top layer: it scrolls with the page, like the button. A resize moves the button: close.
        onBeforeToggle={(event) => {
          const menu = event.currentTarget;
          const button = buttonRef.current;
          if (event.newState !== "open" || !button) return;
          const box = button.getBoundingClientRect();
          menu.style.top = `${box.bottom + scrollY + 14}px`;
          menu.style.right = `${document.documentElement.clientWidth - box.right}px`;
          addEventListener("resize", () => menu.matches(":popover-open") && menu.hidePopover(), {
            once: true,
          });
        }}
        className="absolute inset-auto m-0 w-56 gap-1 border-2 border-ink bg-surface p-2 text-ink shadow-hard open:grid"
      >
        <h2 className="px-3 pt-1 pb-1 text-xs font-bold tracking-widest text-ink-muted uppercase">
          {t("account.title")}
        </h2>
        <AdminLink />
        <SignOutButton />
      </div>
    </>
  );
};
