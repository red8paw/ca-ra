import { createRootRoute, Link, Outlet } from "@tanstack/react-router";
import { AdminLink } from "../admin/admin-gate";
import { AuthGate, SignOutButton } from "../auth/auth-gate";
import { LanguageSelect } from "../i18n/language-select";

export const Route = createRootRoute({
  component: () => (
    <div className="mx-auto min-h-svh max-w-3xl px-4 py-6 sm:px-6 has-data-wide:max-w-6xl">
      <header className="mb-6 flex items-center justify-between gap-3">
        <Link to="/" className="text-3xl font-bold whitespace-nowrap text-accent">
          ca-ra
        </Link>
        <div className="flex items-center gap-3 text-sm whitespace-nowrap sm:gap-4 sm:text-base">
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
