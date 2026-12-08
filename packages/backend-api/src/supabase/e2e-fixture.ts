import type { SupabaseClient } from "@supabase/supabase-js";
import { e2eSongIds, songFiles } from "./test-files";
import { ensureUser, must, newClient, signInWithToken, type TestEnv } from "./test-users";

// D45: E2E on the hosted project. Its own users and songs, apart from the contract tests' rows (D46),
// so CI's two jobs never change each other's data.

export { parseTestEnv } from "./test-users";

const emails = { user: "e2e-user@ca-ra.test", admin: "e2e-admin@ca-ra.test" };

const e2eSong = (id: string, title: string, published: boolean) => ({
  id,
  title,
  artist: "E2E",
  language: "en",
  duration_seconds: 60,
  lyrics: "La la la",
  // On the NAS (test-files.ts), but not real audio: these tests check the links, not the playing.
  ...songFiles(id),
  published_at: published ? new Date().toISOString() : null,
});

export const e2eSongs = {
  published: e2eSong(e2eSongIds.published, "[e2e] Published", true),
  unpublished: e2eSong(e2eSongIds.unpublished, "[e2e] Unpublished", false),
};

export const tearDownE2e = async (env: TestEnv) => {
  const service = newClient(env, env.SUPABASE_SECRET_KEY);
  await must(service.from("songs").delete().in("id", Object.values(e2eSongIds)));
  // D62: the rooms the specs started; members and queue items go with them.
  const hosts = await Promise.all(Object.values(emails).map((email) => ensureUser(service, email)));
  await must(service.from("rooms").delete().in("host_id", hosts));
};

/** What supabase-js would keep in the browser's localStorage, so it starts signed in without Google. */
const browserStorage = async (env: TestEnv, service: SupabaseClient, email: string) => {
  const stored = new Map<string, string>();
  await signInWithToken(env, service, email, {
    getItem: (key) => stored.get(key) ?? null,
    setItem: (key, value) => void stored.set(key, value),
    removeItem: (key) => void stored.delete(key),
  });
  return Object.fromEntries(stored);
};

/** Inserts the songs and signs the user and the admin in. */
export const setUpE2e = async (env: TestEnv) => {
  await tearDownE2e(env);
  const service = newClient(env, env.SUPABASE_SECRET_KEY);
  await must(service.from("songs").insert(Object.values(e2eSongs)));
  const adminId = await ensureUser(service, emails.admin);
  await must(service.from("profiles").update({ role: "admin" }).eq("id", adminId));

  return {
    user: await browserStorage(env, service, emails.user),
    admin: await browserStorage(env, service, emails.admin),
  };
};
