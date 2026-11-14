import { createRootRoute, Link, Outlet } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { AdminLink } from "../admin/admin-gate";
import { AuthGate, SignOutButton } from "../auth/auth-gate";
import { LanguageSelect } from "../i18n/language-select";
import { MicIcon } from "../ui/mic-icon";

// oxlint-disable-next-line react/only-export-components -- a route file exports `Route` with its components (D38)
const NotFound = () => {
  const { t } = useTranslation();
  return (
    <div className="grid justify-items-center gap-4 py-24 text-center">
      <h1 className="text-2xl font-bold">{t("notFound.title")}</h1>
      <Link to="/" className="rounded-full bg-ink px-5 py-2 font-medium text-bg">
        {t("player.backToSongs")}
      </Link>
    </div>
  );
};

export const Route = createRootRoute({
  notFoundComponent: NotFound,
  component: () => (
    <div className="mx-auto min-h-svh max-w-3xl px-4 py-6 sm:px-6 has-data-wide:max-w-6xl">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="flex items-center gap-2 text-2xl font-extrabold tracking-tight whitespace-nowrap text-accent"
        >
          <MicIcon className="size-7" />
          ca-ra
        </Link>
        <div className="flex flex-wrap items-center justify-end gap-1 text-sm whitespace-nowrap sm:gap-2">
          <AdminLink />
          <LanguageSelect />
          <SignOutButton />
        </div>
      </header>
      <main>
        <AuthGate>
          <Outlet />
        </AuthGate>
      </main>
    </div>
  ),
});
