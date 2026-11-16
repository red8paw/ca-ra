import type { SupabaseClient } from "@supabase/supabase-js";
import { ensureUser, must, newClient, signInWithToken, type TestEnv } from "./test-users";

// D45: E2E on the hosted project. Its own user and songs, apart from the contract tests' rows (D46),
// so CI's two jobs never change each other's data.

export { parseTestEnv } from "./test-users";

const emails = { user: "e2e-user@ca-ra.test", admin: "e2e-admin@ca-ra.test" };

const e2eSong = (id: string, youtubeVideoId: string, title: string, published: boolean) => ({
  id,
  youtube_video_id: youtubeVideoId,
  title,
  artist: "E2E",
  language: "en",
  duration_seconds: 60,
  // The paths only need to exist as text: these tests never play the song.
  original_audio_path: `${id}/original.mp3`,
  instrumental_path: `${id}/instrumental.mp3`,
  vocals_path: `${id}/vocals.mp3`,
  lyrics: "La la la",
  synced_lyrics_path: `${id}/karaoke.json`,
  published_at: published ? new Date().toISOString() : null,
});

export const e2eSongs = {
  published: e2eSong(
    "5d1f9a3e-6c2b-4e8a-9f7d-1a2b3c4d5e6f",
    "e-published",
    "[e2e] Published",
    true,
  ),
  review: e2eSong("8b7c6d5e-4f3a-4b2c-9d1e-0f9e8d7c6b5a", "e-in-review", "[e2e] In review", false),
};

/** A video the user requested, with no song yet: the admin spec approves it. */
export const e2eRequestedVideoId = "e-requested";

const videoIds = [
  ...Object.values(e2eSongs).map((song) => song.youtube_video_id),
  e2eRequestedVideoId,
];

// By video, not by song id: approving creates a song with a new id. Its jobs go with it (cascade).
export const tearDownE2e = async (env: TestEnv) => {
  const service = newClient(env, env.SUPABASE_SECRET_KEY);
  await must(service.from("songs").delete().in("youtube_video_id", videoIds));
  await must(service.from("song_requests").delete().in("youtube_video_id", videoIds));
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

/** Inserts the songs and the request, and signs the user and the admin in. */
export const setUpE2e = async (env: TestEnv) => {
  await tearDownE2e(env);
  const service = newClient(env, env.SUPABASE_SECRET_KEY);
  await must(service.from("songs").insert(Object.values(e2eSongs)));
  const userId = await ensureUser(service, emails.user);
  await must(
    service
      .from("song_requests")
      .insert({ youtube_video_id: e2eRequestedVideoId, requested_by: userId }),
  );
  const adminId = await ensureUser(service, emails.admin);
  await must(service.from("profiles").update({ role: "admin" }).eq("id", adminId));

  return {
    user: await browserStorage(env, service, emails.user),
    admin: await browserStorage(env, service, emails.admin),
  };
};
