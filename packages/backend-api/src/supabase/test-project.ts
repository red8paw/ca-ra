import type { SupabaseClient } from "@supabase/supabase-js";
import { AwsClient } from "aws4fetch";
import type { Api } from "../api";
import { adminId, createSeed, otherUserId, songIds, userId } from "../fake/seed";
import { handleSign, handleUpload, type FilesDeps } from "../r2/files-handler";
import { createR2Signer, r2ConfigSchema, type R2Config } from "../r2/r2-sign";
import { supabaseSongAccess } from "./song-access";
import { createSupabaseApi, type FilesFetch } from "./supabase-api";
import {
  ensureUser,
  must,
  newClient,
  parseTestEnv,
  signInWithToken,
  type TestEnv,
} from "./test-users";

// D46: contract tests run on the hosted project. They own the rows below (fixed song ids, made-up
// video ids, three test users) and never touch other rows.

const supabaseEnv = parseTestEnv(import.meta.env);
const r2Config = r2ConfigSchema.safeParse(import.meta.env).data;

/** undefined without the keys (a fork's CI, or no .env): the Supabase tests are skipped. */
export const testEnv = supabaseEnv && r2Config && { ...supabaseEnv, r2: r2Config };
export type ContractEnv = TestEnv & { r2: R2Config };

/** Made-up video ids: a test song never clashes with a real one, and the worker can't download it. */
export const testVideoId = (seedVideoId: string) => `t-${seedVideoId.slice(2)}`;

const emails = {
  [userId]: "contract-user@ca-ra.test",
  [otherUserId]: "contract-other@ca-ra.test",
  [adminId]: "contract-admin@ca-ra.test",
};

/** The fake's seed songs, as test rows: "[test]" titles and files in the R2 bucket. */
const testRows = (realUserId: (seedUserId: string) => string) => {
  const seed = createSeed();
  const ids: string[] = Object.values(songIds);
  const songs = seed.songs
    .filter((song) => ids.includes(song.id))
    .map((song) => {
      const inBucket = (path: string | null) => path?.replace(/^samples\/[^/]+/, song.id) ?? null;
      return {
        ...song,
        youtube_video_id: testVideoId(song.youtube_video_id),
        title: `[test] ${song.title}`,
        original_audio_path: inBucket(song.original_audio_path),
        instrumental_path: inBucket(song.instrumental_path),
        vocals_path: inBucket(song.vocals_path),
        synced_lyrics_path: inBucket(song.synced_lyrics_path),
      };
    });
  return {
    songs,
    jobs: seed.jobs.filter((job) => ids.includes(job.song_id)),
    requests: seed.songRequests.map((request) => ({
      ...request,
      youtube_video_id: testVideoId(request.youtube_video_id),
      requested_by: realUserId(request.requested_by),
    })),
    files: songs.flatMap((song) =>
      [
        song.original_audio_path,
        song.instrumental_path,
        song.vocals_path,
        song.synced_lyrics_path,
      ].filter((path) => path !== null),
    ),
  };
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
  /** Deletes the test rows and files. The test users stay, for the next run. */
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

  const rows = testRows(realUserId);
  const videoIds = [
    ...new Set([...rows.songs, ...rows.requests].map((row) => row.youtube_video_id)),
  ];
  const r2Sign = createR2Signer(env.r2);
  // Every file a test wrote (D51: each timings edit adds one), so clear() can delete them.
  const written = new Set(rows.files);
  const deps: FilesDeps = {
    accessFor: supabaseSongAccess(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY),
    sign: async (method, key, seconds) => {
      if (method === "PUT") written.add(key);
      return r2Sign(method, key, seconds);
    },
  };
  // The Pages Function's handlers, called in-process with the real RLS and R2 (D81).
  const filesFetch: FilesFetch = (path, init) => {
    const request = new Request(`http://localhost${path}`, init);
    return path === "/api/files/sign" ? handleSign(request, deps) : handleUpload(request, deps);
  };
  await Promise.all(
    rows.files.map(async (path) => {
      const put = await fetch(await r2Sign("PUT", path, 60), { method: "PUT", body: "test" });
      if (!put.ok) throw new Error(`Upload ${path}: HTTP ${put.status}`);
    }),
  );
  const aws = new AwsClient({ ...env.r2, service: "s3", region: "auto" });
  const bucketUrl = `https://${env.r2.accountId}.r2.cloudflarestorage.com/${env.r2.bucket}`;

  const deleteRows = async () => {
    await must(service.from("song_requests").delete().in("requested_by", Object.values(realIds)));
    // Members and queue items go with their room (on delete cascade).
    await must(service.from("rooms").delete().in("host_id", Object.values(realIds)));
    // Also removes songs the tests approved; jobs go with their song (on delete cascade).
    await must(service.from("songs").delete().in("youtube_video_id", videoIds));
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
      await must(service.from("songs").insert(rows.songs));
      await must(service.from("jobs").insert(rows.jobs));
      await must(service.from("song_requests").insert(rows.requests));
    },
    clear: async () => {
      await deleteRows();
      await Promise.all(
        [...written].map(async (key) => {
          const deleted = await aws.fetch(`${bucketUrl}/${key}`, { method: "DELETE" });
          if (deleted.status !== 204) throw new Error(`Delete ${key}: HTTP ${deleted.status}`);
        }),
      );
      written.clear();
    },
  };
};
