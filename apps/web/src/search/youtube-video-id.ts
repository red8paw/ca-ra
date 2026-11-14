// D36: the database checks the same format.
const videoIdFormat = /^[A-Za-z0-9_-]{11}$/;
const youtubeHosts = ["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"];

const toUrl = (text: string) => {
  try {
    return new URL(text.includes("://") ? text : `https://${text}`);
  } catch {
    return null;
  }
};

const idInUrl = (url: URL) => {
  if (url.hostname === "youtu.be") return url.pathname.slice(1);
  if (!youtubeHosts.includes(url.hostname)) return null;
  if (url.pathname === "/watch") return url.searchParams.get("v");
  return /^\/shorts\/([^/]+)$/.exec(url.pathname)?.[1] ?? null;
};

/** The video id from a YouTube link (watch, youtu.be, shorts) or a bare id; null for anything else. */
export const parseYouTubeVideoId = (input: string): string | null => {
  const text = input.trim();
  if (videoIdFormat.test(text)) return text;
  const url = toUrl(text);
  const id = url && idInUrl(url);
  return id && videoIdFormat.test(id) ? id : null;
};
