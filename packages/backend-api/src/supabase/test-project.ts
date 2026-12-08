import type { SupabaseClient } from "@supabase/supabase-js";
import type { Api } from "../api";
import { adminId, createSeed, otherUserId, songIds, userId } from "../fake/seed";
import { handleSign, type FilesDeps } from "../files/files-handler";
import { createS3Signer, s3ConfigSchema, type S3Config } from "../files/s3-sign";
import { supabaseSongAccess } from "./song-access";
import { createSupabaseApi, type FilesFetch } from "./supabase-api";
import { songFiles } from "./test-files";
import {
  ensureUser,
  must,
  newClient,
  parseTestEnv,
  signInWithToken,
  type TestEnv,
} from "./test-users";

// D46: contract tests run on the hosted project. They own the rows below (the seed's made-up ISRCs,
// three test users) and never touch other rows. Their files are on the NAS (test-files.ts).

const supabaseEnv = parseTestEnv(import.meta.env);
const s3Config = s3ConfigSchema.safeParse(import.meta.env).data;

/** undefined without the keys (a fork's CI, or no .env): the Supabase tests are skipped. */
export const testEnv = supabaseEnv && s3Config && { ...supabaseEnv, s3: s3Config };
export type ContractEnv = TestEnv & { s3: S3Config };

const emails = {
  [userId]: "contract-user@ca-ra.test",
  [otherUserId]: "contract-other@ca-ra.test",
  [adminId]: "contract-admin@ca-ra.test",
};

/** The fake's seed songs, as test rows: "[test]" titles and their files on the NAS. */
const testSongs = () => {
  const ids: string[] = Object.values(songIds);
  return createSeed()
    .songs.filter((song) => ids.includes(song.id))
    .map((song) => ({ ...song, ...songFiles(song.id), title: `[test] ${song.title}` }));
};

export type TestProject = {
  user: Api;
  admin: Api;
  signedOut: Api;
  /** Raw clients, to test what the Api never does (direct writes, other users' rows). */
  clients: {
    user: SupabaseClient;
    admin: SupabaseClient;
    signedOut: SupabaseClient;
    service: SupabaseClient;
  };
  userIds: { user: string; other: string; admin: string };
  /** Deletes the test rows and inserts them again. */
  reset: () => Promise<void>;
  /** Deletes the test rows. The test users stay, for the next run. */
  clear: () => Promise<void>;
};

export const connectTestProject = async (env: ContractEnv): Promise<TestProject> => {
  const service = newClient(env, env.SUPABASE_SECRET_KEY);

  const realIds: Record<string, string> = {
    [userId]: await ensureUser(service, emails[userId]),
    [otherUserId]: await ensureUser(service, emails[otherUserId]),
    [adminId]: await ensureUser(service, emails[adminId]),
  };
  const realUserId = (seedUserId: string) => {
    const id = realIds[seedUserId];
    if (!id) throw new Error(`No test user for ${seedUserId}`);
    return id;
  };
  await must(service.from("profiles").update({ role: "admin" }).eq("id", realUserId(adminId)));

  const clients = {
    user: await signInWithToken(env, service, emails[userId]),
    admin: await signInWithToken(env, service, emails[adminId]),
    signedOut: newClient(env, env.VITE_SUPABASE_PUBLISHABLE_KEY),
  };

  const deps: FilesDeps = {
    accessFor: supabaseSongAccess(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY),
    sign: createS3Signer(env.s3),
  };
  // The Pages Function's handler, called in-process with the real RLS and NAS (D81).
  const filesFetch: FilesFetch = (path, init) =>
    handleSign(new Request(`http://localhost${path}`, init), deps);

  const songs = testSongs();
  const deleteRows = async () => {
    // Members and queue items go with their room, favourites with their song (on delete cascade).
    await must(service.from("rooms").delete().in("host_id", Object.values(realIds)));
    await must(
      service
        .from("songs")
        .delete()
        .in(
          "id",
          songs.map((song) => song.id),
        ),
    );
  };

  return {
    user: createSupabaseApi(clients.user, filesFetch),
    admin: createSupabaseApi(clients.admin, filesFetch),
    signedOut: createSupabaseApi(clients.signedOut, filesFetch),
    clients: { ...clients, service },
    userIds: {
      user: realUserId(userId),
      other: realUserId(otherUserId),
      admin: realUserId(adminId),
    },
    reset: async () => {
      await deleteRows();
      await must(service.from("songs").insert(songs));
    },
    clear: deleteRows,
  };
};
