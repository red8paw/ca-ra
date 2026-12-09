import { z } from "zod";

/** The part of localStorage this needs. Absent (Node, blocked site data): every call signs again. */
export type UrlStorage = Pick<Storage, "getItem" | "setItem">;

/** Signs the given paths for `signedUrlSeconds`; returns each path's URL. */
export type Sign = (paths: string[]) => Promise<Record<string, string>>;

// D65: the browser caches a file by its full URL, and each signing makes a new URL: with a new URL on
// every page load, every replay downloaded the whole song again. Reusing the URL lets the browser serve
// a replay from its own cache (the NAS sends an ETag; a recheck is a 304).
export const signedUrlSeconds = 24 * 60 * 60;

// Reuse a URL only while it still works for a whole song and some seeking.
const minLifeLeftMs = 60 * 60 * 1000;

// ".nas": links saved before point at R2, which no longer has the files; a new key never reads them.
const storageKey = "ca-ra.signedUrls.nas";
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
  // Dropping the expired ones also keeps the saved list small.
  const live = (all: Saved): Saved =>
    Object.fromEntries(
      Object.entries(all).filter(([, entry]) => entry.expiresAt - now > minLifeLeftMs),
    );
  const saved = live(read(storage));
  const missing = paths.filter((path) => !saved[path]);
  if (missing.length > 0) {
    // `now` is before the signing, so the real expiry is a little later than this.
    const expiresAt = now + signedUrlSeconds * 1000;
    const signed = await sign(missing);
    const added: Saved = {};
    for (const [path, url] of Object.entries(signed)) added[path] = { url, expiresAt };
    Object.assign(saved, added);
    // Read again: another call (the cover and the audio sign at once) may have saved its URLs meanwhile.
    write(storage, { ...live(read(storage)), ...added });
  }
  return (path) => {
    const entry = saved[path];
    if (!entry) throw new Error(`No signed URL for ${path}`);
    return entry.url;
  };
};
