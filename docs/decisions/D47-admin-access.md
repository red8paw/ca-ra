# D47: Admin pages: guarded in the UI and by RLS; the fake signs in as admin

- **Status:** decided · 2026-11-14
- **Tags:** admin, auth, security, routing, testing
- **Code:** `apps/web/src/admin/admin-gate.tsx`, `apps/web/src/routes/admin.tsx`, `apps/web/src/api/api.ts`,
  `apps/web/playwright.config.ts`,
  `supabase/migrations/20261113120000_initial_schema.sql` (`private.is_admin`, `private.require_admin`)
- **Related:** D31, D35, D36, D39, D45

## Decision

1. Admin pages live under `/admin` (`/admin/requests`, `/admin/songs`, `/admin/songs/$songId`); `/admin` redirects
   to `/admin/requests`.
2. Two guards. The UI: `AdminGate` shows the admin pages only to an admin, and only an admin sees the header link.
   The database: RLS policies and `private.require_admin()` in the SQL functions. **RLS is the real guard**: anyone
   can change the JavaScript in their browser, nobody can change the database's rules.
3. The fake signs in as `VITE_FAKE_ROLE`: `admin` (the default) or `user`. A typo stops the app at startup. An admin
   sees every user page and every admin page, so one dev session shows both. User pages show published songs only,
   for admins too, so they look the same as for a user. `VITE_FAKE_ROLE=user pnpm dev` shows what a user sees.
   The fake E2E build sets `user`: it tests the user flows; the admin flow runs on the real project.

## Why

The UI guard is for people: a user never sees pages they can't use. It protects nothing. The contract tests (D46)
prove the database refuses a user, on the fake and on the real project.

## Rejected

- UI guard only: a user could call the admin SQL functions directly.
- Picking the role from `import.meta.env.DEV`: it hides which role you get, and dev can't show a user's view.
- A true/false `isAdmin`: `createFakeApi` takes a role, and the domain's `roles` already lists the allowed values.
