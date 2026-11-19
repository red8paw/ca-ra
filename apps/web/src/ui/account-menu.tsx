import { useId, useRef } from "react";
import { useTranslation } from "react-i18next";
import { AdminLink } from "../admin/admin-gate";
import { SignOutButton } from "../auth/auth-gate";
import { useProfile } from "../auth/use-profile";
import { Avatar } from "../components/avatar";
import { blurAfterMouseClick, iconButton } from "../components/controls";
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
          className={iconButton}
        >
          <Avatar
            name={profile.data.name}
            avatarUrl={profile.data.avatarUrl}
            className="size-7 text-sm"
          />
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
        // whitespace-normal: the header row is nowrap, but a long name here wraps (wrap-anywhere: even one long word).
        className="absolute inset-auto m-0 w-56 gap-1 border-2 border-ink bg-surface p-2 whitespace-normal text-ink shadow-hard open:grid"
      >
        {/* D78: who is signed in, as Google names them. */}
        <div className="flex items-center gap-3 px-3 pt-1 pb-2">
          <Avatar
            name={profile.data.name}
            avatarUrl={profile.data.avatarUrl}
            className="size-10 text-lg"
          />
          <h2 className="min-w-0 font-bold wrap-anywhere">
            {profile.data.name ?? t("account.title")}
          </h2>
        </div>
        <AdminLink />
        <SignOutButton />
      </div>
    </>
  );
};
