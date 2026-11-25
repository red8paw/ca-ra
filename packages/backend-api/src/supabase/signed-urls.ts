import { z } from "zod";

/** The part of localStorage this needs. Absent (Node, blocked site data): every call signs again. */
export type UrlStorage = Pick<Storage, "getItem" | "setItem">;

/** Signs the given paths for `seconds`; returns each path's URL. */
export type Sign = (paths: string[], seconds: number) => Promise<Record<string, string>>;

// D65: Supabase bills every download as egress, even a CDN cache hit (free plan: 5 GB a month).
// Each signing makes a new token, so a new URL, and the browser caches a file by its full URL: with
// a new URL on every page load, every replay downloaded the whole song again. Reusing the URL lets
// the browser serve a replay from its own cache (Storage sends an ETag; a recheck is a 304).
export const signedUrlSeconds = 24 * 60 * 60;

// Reuse a URL only while it still works for a whole song and some seeking.
const minLifeLeftMs = 60 * 60 * 1000;

const storageKey = "ca-ra.signedUrls";
const savedSchema = z.record(z.string(), z.object({ url: z.url(), expiresAt: z.number() }));
type Saved = z.infer<typeof savedSchema>;

// localStorage can throw (blocked site data) or hold anything: losing the saved URLs only costs a download.
const read = (storage: UrlStorage | undefined): Saved => {
  try {
    const saved = savedSchema.safeParse(JSON.parse(storage?.getItem(storageKey) ?? "{}"));
    return saved.success ? saved.data : {};
  } catch {
    return {};
  }
};

const write = (storage: UrlStorage | undefined, saved: Saved) => {
  try {
    storage?.setItem(storageKey, JSON.stringify(saved));
  } catch {
    // Full or blocked: the next call signs again.
  }
};

/**
 * Returns a signed URL for each path: the saved one while it has more than an hour left, else a new
 * one. Call it only after RLS has let the user read the song: a saved URL skips the files Function.
 */
export const signWithReuse = async (
  paths: string[],
  sign: Sign,
  storage: UrlStorage | undefined,
  now = Date.now(),
): Promise<(path: string) => string> => {
  // Dropping the expired ones here also keeps the saved list small.
  const saved = Object.fromEntries(
    Object.entries(read(storage)).filter(([, entry]) => entry.expiresAt - now > minLifeLeftMs),
  );
  const missing = paths.filter((path) => !saved[path]);
  if (missing.length > 0) {
    // `now` is before the signing, so the real expiry is a little later than this.
    const expiresAt = now + signedUrlSeconds * 1000;
    const signed = await sign(missing, signedUrlSeconds);
    for (const [path, url] of Object.entries(signed)) saved[path] = { url, expiresAt };
    write(storage, saved);
  }
  return (path) => {
    const entry = saved[path];
    if (!entry) throw new Error(`No signed URL for ${path}`);
    return entry.url;
  };
};
