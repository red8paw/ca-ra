import { ensureUser, must, newClient, signInWithToken, type TestEnv } from "./test-users";

// D45: E2E on the hosted project. Its own user and songs, apart from the contract tests' rows (D46),
// so CI's two jobs never change each other's data.

export { parseTestEnv } from "./test-users";

const email = "e2e-user@ca-ra.test";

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

const ids = Object.values(e2eSongs).map((song) => song.id);

export const tearDownE2e = async (env: TestEnv) => {
  const service = newClient(env, env.SUPABASE_SECRET_KEY);
  await must(service.from("songs").delete().in("id", ids));
};

/**
 * Inserts the songs and signs the user in. Returns what supabase-js would keep in the browser's
 * localStorage, so the browser starts signed in without Google.
 */
export const setUpE2e = async (env: TestEnv): Promise<Record<string, string>> => {
  await tearDownE2e(env);
  const service = newClient(env, env.SUPABASE_SECRET_KEY);
  await must(service.from("songs").insert(Object.values(e2eSongs)));
  await ensureUser(service, email);

  const stored = new Map<string, string>();
  await signInWithToken(env, service, email, {
    getItem: (key) => stored.get(key) ?? null,
    setItem: (key, value) => void stored.set(key, value),
    removeItem: (key) => void stored.delete(key),
  });
  return Object.fromEntries(stored);
};
