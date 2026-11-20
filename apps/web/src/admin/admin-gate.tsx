import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useIsAdmin, useProfile } from "../auth/use-profile";
import { menuItem } from "../components/controls";

// INTERVIEW: UX, not security: anyone can edit JS in DevTools. The real check is in Postgres: private.require_admin() + RLS (initial_schema.sql), proven by contract.test.ts rule 7.
/** Admin pages show only to admins. RLS is the real guard; this is the UI, like AuthGate. */
export const AdminGate = ({ children }: { children: ReactNode }) => {
  const { t } = useTranslation();
  const profile = useProfile();

  if (!profile.data) return null;
  return profile.data.role === "admin" ? (
    children
  ) : (
    <p role="alert" className="text-danger">
      {t("admin.adminsOnly")}
    </p>
  );
};

export const AdminLink = () => {
  const { t } = useTranslation();
  if (!useIsAdmin()) return null;
  return (
    <Link
      to="/admin/requests"
      // In the account menu: the page changes under it, so close it.
      onClick={(event) => event.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover()}
      className={menuItem}
    >
      {t("admin.link")}
    </Link>
  );
};
