import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Api } from "../api";
import { adminId, createSeed, otherUserId, songIds, userId } from "../fake/seed";
import { createSupabaseApi } from "./supabase-api";

// D46: contract tests run on the hosted project. They own the rows below (fixed song ids, made-up
// video ids, three test users) and never touch other rows.

const envSchema = z.object({
  VITE_SUPABASE_URL: z.url(),
  VITE_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  SUPABASE_SECRET_KEY: z.string().min(1),
});
export type TestEnv = z.infer<typeof envSchema>;

/** undefined without the keys (a fork's CI, or no .env): the Supabase tests are skipped. */
export const testEnv: TestEnv | undefined = envSchema.safeParse(import.meta.env).data;

/** Made-up video ids: a test song never clashes with a real one, and the worker can't download it. */
export const testVideoId = (seedVideoId: string) => `t-${seedVideoId.slice(2)}`;

const emails = {
  [userId]: "contract-user@ca-ra.test",
  [otherUserId]: "contract-other@ca-ra.test",
  [adminId]: "contract-admin@ca-ra.test",
};

const newClient = (env: TestEnv, key: string) =>
  createClient(env.VITE_SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

const must = async (request: PromiseLike<{ error: Error | null }>) => {
  const { error } = await request;
  if (error) throw error;
};

/** The fake's seed songs, as test rows: "[test]" titles and files in the private bucket. */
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
  clients: { user: SupabaseClient; signedOut: SupabaseClient; service: SupabaseClient };
  userIds: { user: string; other: string; admin: string };
  files: string[];
  /** Deletes the test rows and inserts them again. */
  reset: () => Promise<void>;
  /** Deletes the test rows and files. The test users stay, for the next run. */
  clear: () => Promise<void>;
};

export const connectTestProject = async (env: TestEnv): Promise<TestProject> => {
  const service = newClient(env, env.SUPABASE_SECRET_KEY);

  const { data: list, error } = await service.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  const ensureUser = async (email: string) => {
    const existing = list.users.find((user) => user.email === email);
    if (existing) return existing.id;
    const created = await service.auth.admin.createUser({ email, email_confirm: true });
    if (created.error) throw created.error;
    return created.data.user.id;
  };
  const realIds: Record<string, string> = {
    [userId]: await ensureUser(emails[userId]),
    [otherUserId]: await ensureUser(emails[otherUserId]),
    [adminId]: await ensureUser(emails[adminId]),
  };
  const realUserId = (seedUserId: string) => {
    const id = realIds[seedUserId];
    if (!id) throw new Error(`No test user for ${seedUserId}`);
    return id;
  };
  await must(service.from("profiles").update({ role: "admin" }).eq("id", realUserId(adminId)));

  // D45: a magic-link token exchanged in the test; no email is sent.
  const signIn = async (email: string) => {
    const link = await service.auth.admin.generateLink({ type: "magiclink", email });
    if (link.error) throw link.error;
    const client = newClient(env, env.VITE_SUPABASE_PUBLISHABLE_KEY);
    const verified = await client.auth.verifyOtp({
      type: "email",
      token_hash: link.data.properties.hashed_token,
    });
    if (verified.error) throw verified.error;
    return client;
  };
  const clients = {
    user: await signIn(emails[userId]),
    admin: await signIn(emails[adminId]),
    signedOut: newClient(env, env.VITE_SUPABASE_PUBLISHABLE_KEY),
  };

  const rows = testRows(realUserId);
  const videoIds = [
    ...new Set([...rows.songs, ...rows.requests].map((row) => row.youtube_video_id)),
  ];
  const songs = service.storage.from("songs");
  const uploads = await Promise.all(
    rows.files.map((path) =>
      // The bucket allows only these types (initial migration); a Blob sends its own type.
      songs.upload(
        path,
        new Blob(["test"], { type: path.endsWith(".json") ? "application/json" : "audio/mpeg" }),
        { upsert: true },
      ),
    ),
  );
  const failed = uploads.find((upload) => upload.error);
  if (failed?.error) throw failed.error;

  const deleteRows = async () => {
    await must(service.from("song_requests").delete().in("requested_by", Object.values(realIds)));
    // Also removes songs the tests approved; jobs go with their song (on delete cascade).
    await must(service.from("songs").delete().in("youtube_video_id", videoIds));
  };

  return {
    user: createSupabaseApi(clients.user),
    admin: createSupabaseApi(clients.admin),
    signedOut: createSupabaseApi(clients.signedOut),
    clients: { user: clients.user, signedOut: clients.signedOut, service },
    userIds: {
      user: realUserId(userId),
      other: realUserId(otherUserId),
      admin: realUserId(adminId),
    },
    files: rows.files,
    reset: async () => {
      await deleteRows();
      await must(service.from("songs").insert(rows.songs));
      await must(service.from("jobs").insert(rows.jobs));
      await must(service.from("song_requests").insert(rows.requests));
    },
    clear: async () => {
      await deleteRows();
      await must(songs.remove(rows.files));
    },
  };
};
