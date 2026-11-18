import { createRootRoute, Link, Outlet } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { AdminLink } from "../admin/admin-gate";
import { AuthGate } from "../auth/auth-gate";
import { StartRoomButton } from "../rooms/start-room-button";
import { LogoMark } from "../components/logo-mark";
import { NotFound } from "../components/not-found";
import { SettingsMenu } from "../ui/settings-menu";

// oxlint-disable-next-line react/only-export-components -- a route file exports `Route` with its components (D38)
const PageNotFound = () => {
  const { t } = useTranslation();
  return <NotFound title={t("notFound.title")} />;
};

// oxlint-disable-next-line react/only-export-components -- a route file exports `Route` with its components (D38)
const RootLayout = () => {
  const { t } = useTranslation();
  return (
    <div className="mx-auto min-h-svh max-w-6xl px-4 py-6 sm:px-6">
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
        {/* D66: the chicken in Memphis pink; it sings (wiggles) on hover. */}
        <Link
          to="/"
          translate="no"
          className="group flex items-center gap-2 text-3xl font-black tracking-tight whitespace-nowrap transition-colors hover:text-accent"
        >
          <LogoMark className="size-10 origin-bottom text-pink motion-safe:group-hover:animate-wiggle" />
          Cà Ra
        </Link>
        <div className="flex items-center gap-1 text-sm whitespace-nowrap sm:gap-2">
          <StartRoomButton />
          <AdminLink />
          <SettingsMenu />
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
