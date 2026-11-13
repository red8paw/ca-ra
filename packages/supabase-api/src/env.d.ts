// Vitest fills import.meta.env from the repo's .env (vitest.config.ts); tests parse it with zod.
// oxlint-disable-next-line typescript/consistent-type-definitions -- declaration merging
interface ImportMeta {
  readonly env: Record<string, string | undefined>;
}
