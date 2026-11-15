import { createRootRoute, Link, Outlet } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { AdminLink } from "../admin/admin-gate";
import { AuthGate, SignOutButton } from "../auth/auth-gate";
import { LanguageSelect } from "../i18n/language-select";
import { MicIcon } from "../ui/mic-icon";
import { NotFound } from "../ui/not-found";
import { ThemeSelect } from "../ui/theme-select";

// oxlint-disable-next-line react/only-export-components -- a route file exports `Route` with its components (D38)
const PageNotFound = () => {
  const { t } = useTranslation();
  return <NotFound title={t("notFound.title")} />;
};

// oxlint-disable-next-line react/only-export-components -- a route file exports `Route` with its components (D38)
const RootLayout = () => {
  const { t } = useTranslation();
  return (
    <div className="mx-auto min-h-svh max-w-3xl px-4 py-6 sm:px-6 has-data-wide:max-w-6xl">
      {/* WCAG 2.4.1: the first Tab offers a jump past the header. */}
      <a
        href="#main"
        // Focus, not a hash jump: a jump adds a history entry, and the router would cross-fade to it.
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("main")?.focus();
        }}
        className="sr-only rounded-full bg-ink font-medium text-bg focus:not-sr-only focus:px-4 focus:py-2 focus:absolute focus:top-4 focus:left-4 focus:z-20"
      >
        {t("skipToContent")}
      </a>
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
          <ThemeSelect />
          <SignOutButton />
        </div>
      </header>
      <main id="main" tabIndex={-1} className="outline-none">
        <AuthGate>
          <Outlet />
        </AuthGate>
      </main>
    </div>
  );
};

export const Route = createRootRoute({
  notFoundComponent: PageNotFound,
  component: RootLayout,
});
