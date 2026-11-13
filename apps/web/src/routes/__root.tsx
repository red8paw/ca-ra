import { createRootRoute, Link, Outlet } from "@tanstack/react-router";
import { LanguageSelect } from "../i18n/language-select";

export const Route = createRootRoute({
  component: () => (
    <div className="mx-auto min-h-svh max-w-3xl p-6">
      <header className="mb-6 flex items-center justify-between gap-4">
        <Link to="/" className="text-3xl font-bold">
          ca-ra
        </Link>
        <LanguageSelect />
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  ),
});
