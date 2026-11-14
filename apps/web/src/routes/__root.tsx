import { createRootRoute, Link, Outlet } from "@tanstack/react-router";
import { AdminLink } from "../admin/admin-gate";
import { AuthGate, SignOutButton } from "../auth/auth-gate";
import { LanguageSelect } from "../i18n/language-select";

export const Route = createRootRoute({
  component: () => (
    <div className="mx-auto min-h-svh max-w-3xl px-4 py-6 sm:px-6 has-data-wide:max-w-6xl">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="flex items-center gap-2 text-2xl font-extrabold tracking-tight whitespace-nowrap text-accent"
        >
          {/* A microphone: the logo mark. */}
          <svg viewBox="0 0 24 24" className="size-7" fill="currentColor" aria-hidden>
            <rect x="8.5" y="2.5" width="7" height="12" rx="3.5" />
            <path
              d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21M8.5 21h7"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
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
