import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

// Test users on the hosted project, for the contract tests (D46) and the E2E setup (D45).

const testEnvSchema = z.object({
  VITE_SUPABASE_URL: z.url(),
  VITE_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  SUPABASE_SECRET_KEY: z.string().min(1),
});
export type TestEnv = z.infer<typeof testEnvSchema>;

/** undefined without the keys (a fork's CI, or no .env): the Supabase tests are skipped. */
export const parseTestEnv = (source: Record<string, string | undefined>): TestEnv | undefined =>
  testEnvSchema.safeParse(source).data;

type SessionStorage = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
};

export const newClient = (env: TestEnv, key: string, storage?: SessionStorage) =>
  createClient(env.VITE_SUPABASE_URL, key, {
    auth: { persistSession: storage !== undefined, autoRefreshToken: false, storage },
  });

export const must = async (request: PromiseLike<{ error: Error | null }>) => {
  const { error } = await request;
  if (error) throw error;
};

/** The user's id. The first run creates the user; later runs reuse it. */
export const ensureUser = async (service: SupabaseClient, email: string) => {
  const { data, error } = await service.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  const existing = data.users.find((user) => user.email === email);
  if (existing) return existing.id;
  const created = await service.auth.admin.createUser({ email, email_confirm: true });
  if (created.error) throw created.error;
  return created.data.user.id;
};

/** D45: a magic-link token, exchanged here; no email is sent and no password exists. */
export const signInWithToken = async (
  env: TestEnv,
  service: SupabaseClient,
  email: string,
  storage?: SessionStorage,
) => {
  const link = await service.auth.admin.generateLink({ type: "magiclink", email });
  if (link.error) throw link.error;
  const client = newClient(env, env.VITE_SUPABASE_PUBLISHABLE_KEY, storage);
  const verified = await client.auth.verifyOtp({
    type: "email",
    token_hash: link.data.properties.hashed_token,
  });
  if (verified.error) throw verified.error;
  return client;
};
