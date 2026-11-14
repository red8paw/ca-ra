import { createRootRoute, Link, Outlet } from "@tanstack/react-router";
import { AdminLink } from "../admin/admin-gate";
import { AuthGate, SignOutButton } from "../auth/auth-gate";
import { LanguageSelect } from "../i18n/language-select";

export const Route = createRootRoute({
  component: () => (
    <div className="mx-auto min-h-svh max-w-3xl p-6">
      <header className="mb-6 flex items-center justify-between gap-4">
        <Link to="/" className="text-3xl font-bold">
          ca-ra
        </Link>
        <div className="flex items-center gap-4">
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
