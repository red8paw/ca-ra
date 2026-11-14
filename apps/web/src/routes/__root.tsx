import { createRootRoute, Link, Outlet } from "@tanstack/react-router";
import { AdminLink } from "../admin/admin-gate";
import { AuthGate, SignOutButton } from "../auth/auth-gate";
import { LanguageSelect } from "../i18n/language-select";
import { MicIcon } from "../ui/mic-icon";

export const Route = createRootRoute({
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
