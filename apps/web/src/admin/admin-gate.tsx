import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useIsAdmin, useProfile } from "../auth/use-profile";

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
      className="rounded-full px-3 py-1.5 text-ink-muted transition-colors hover:bg-ink/10 hover:text-ink"
    >
      {t("admin.link")}
    </Link>
  );
};
