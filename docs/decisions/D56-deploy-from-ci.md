# D56: Deploy to Cloudflare Pages from GitHub Actions, after every check passes

- **Status:** decided · 2026-11-16
- **Tags:** hosting, ci, security
- **Code:** `.github/workflows/ci.yml` (`deploy` job), `apps/web/src/api/api.ts`
- **Related:** D24, D33, D45

## Decision

- A `deploy` job in `ci.yml` runs on a push to `main`, after `check`, `worker` and `e2e` pass. It builds
  `apps/web` with `VITE_API=supabase` and uploads `apps/web/dist` with `wrangler pages deploy` (an exact
  version) to the Pages project `cara` (a Direct Upload project, created once by hand; live at
  `https://cara-99y.pages.dev`).
- Secrets in GitHub: `CLOUDFLARE_API_TOKEN` (Account → Cloudflare Pages → Edit, nothing else) and
  `CLOUDFLARE_ACCOUNT_ID`. The publishable key is the one the tests already use.
- Only production. No preview deploys for other branches or PRs.

## Why

A failing test can never reach the live site. The build runs on the same Node and pnpm as the tests, and the
whole deploy is in the repo, where it can be read and reviewed.

## Rejected

- Cloudflare's Git integration: it builds and deploys even when CI fails, and its build image needs settings to
  match Node 24 and our pnpm version.
- Deploying by hand from a laptop: nothing in the repo shows how the live site was built.
- Checking the env at build time in `vite.config.ts`: Vite loads the config with Node, which can't import
  `supabase-api`'s raw `.ts` files without the runner config loader on every Vite and Vitest command. The
  E2E build uses the same settings and runs first.

## Consequences

- Supabase Auth must allow the Pages URL: Site URL and a redirect URL `https://cara-99y.pages.dev/**` (D24).
- Without the Cloudflare secrets the `deploy` job fails; the checks still show their own result.
