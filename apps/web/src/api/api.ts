import { roles, type Api } from "@ca-ra/backend-api";
import { z } from "zod";

const envSchema = z.discriminatedUnion("VITE_API", [
  // D47: the fake signs in as admin by default (VITE_FAKE_ROLE=user to be a user).
  z.object({ VITE_API: z.literal("fake"), VITE_FAKE_ROLE: z.enum(roles).default("admin") }),
  z.object({
    VITE_API: z.literal("supabase"),
    VITE_SUPABASE_URL: z.url(),
    VITE_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  }),
]);

// D39: the build picks the Api; it never changes at runtime. A typo fails here, at startup.
// Only dev falls back to the fake: a deploy that forgets VITE_API must not ship fake data.
export const parseApiEnv = (env: Record<string, unknown>, dev: boolean) =>
  envSchema.parse({ ...env, VITE_API: env.VITE_API ?? (dev ? "fake" : undefined) });

// shortcut: checked in the browser, not at build time. The deploy (D56) runs only after the E2E build with the
// same settings passes. A build-time check in vite.config.ts needs Vite's runner config loader (backend-api is
// raw .ts); add it if deploy settings ever move out of ci.yml.
const env = parseApiEnv(import.meta.env, import.meta.env.DEV);

// Dynamic imports: each build downloads only its own Api, so production never loads the fake
// (seed lyrics, generator) and the fake build never loads supabase-js.
const createApi = async (): Promise<Api> => {
  if (env.VITE_API === "supabase") {
    // INTERVIEW: dynamic import: each build downloads only its own Api. Prod never loads the fake; the fake build never loads supabase-js.
    const { connectSupabase } = await import("@ca-ra/backend-api/supabase");
    return connectSupabase(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY);
  }
  // Only for the bundler, never runs: in a Supabase build Vite turns this into `if ("supabase" === "supabase")`,
  // so the bundler sees the fake below can't run and leaves it out of the build.
  // INTERVIEW: env.VITE_API is a runtime value (zod), the bundler can't read it. import.meta.env is replaced with a literal at build time → "supabase" === "supabase" → always throws → the fake import below is dead code, removed.
  if (import.meta.env.VITE_API === "supabase") throw new Error("VITE_API is supabase");
  const { createFakeApi } = await import("@ca-ra/backend-api/fake");
  // D44: `/?songs=1000` adds made-up songs, to demo and measure search at scale. Read once at startup.
  const generatedSongs = z.coerce
    .number()
    .int()
    .min(0)
    .max(5000)
    .catch(0)
    .parse(new URLSearchParams(window.location.search).get("songs"));
  return createFakeApi({ signedInAs: env.VITE_FAKE_ROLE, generatedSongs });
};

// shortcut: the app waits for the Api chunk, one more round trip before the first render; measure it on
// 4G on perf day, and if it matters, pick the file with a vite.config alias and import it statically.
export const api = await createApi();
