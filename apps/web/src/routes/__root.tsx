import { createRootRoute, Link, Outlet } from "@tanstack/react-router";

export const Route = createRootRoute({
  component: () => (
    <div className="mx-auto min-h-svh max-w-3xl p-6">
      <header className="mb-6">
        <Link to="/" className="text-3xl font-bold">
          ca-ra
        </Link>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  ),
});
