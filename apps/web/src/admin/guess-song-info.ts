import type { SongInfo } from "@ca-ra/supabase-api";
import { normalise } from "../search/normalise";
import type { YoutubeVideo } from "./youtube-video";

// Words about the upload, not the song: "(Official Music Video)", "| M/V |", "[4K Remaster]".
const noiseWords = /\b(official|music|lyrics?|video|audio|m\/v|mv|4k|hd|remaster(ed)?)\b/gi;
const isNoise = (text: string) => text.replace(noiseWords, "").replace(/[\s()[\]]/g, "") === "";

const withoutNoise = (title: string) =>
  title.replace(/\s*[([][^)\]]*[)\]]/g, (part) => (isNoise(part) ? "" : part));

const withoutQuotes = (text: string) => text.trim().replace(/^['"‘“](.*)['"’”]$/u, "$1");

// "Sơn Tùng M-TP Official", "AdeleVEVO", "Tuấn Ngọc - Topic" → the artist's name.
const channelArtist = (channel: string) =>
  channel
    .replace(/\s*-\s*Topic$/i, "")
    .replace(/VEVO$/, "")
    .replace(/\bofficial\b/gi, "")
    .trim();

// "LẠC TRÔI" → "Lạc Trôi". Mixed case is the uploader's choice ("TRANG x KHOA VŨ"): kept.
const fixCaps = (text: string) =>
  text === text.toUpperCase() && text !== text.toLowerCase()
    ? text.toLowerCase().replace(/(^|\s)\p{Ll}/gu, (wordStart) => wordStart.toUpperCase())
    : text;

// Letters only Vietnamese uses (é or ê alone could be French).
const vietnameseLetters = /[ăđơư]|[ạảẹẻẽịỉĩọỏụủũỳỵỷỹ]|[ấầẩẫậắằẳẵặếềểễệốồổỗộớờởỡợứừửữự]/u;

/**
 * D35: a first guess at the song from its YouTube title and channel, for the admin to check. Handles
 * "Artist - Title", "TITLE | … | ARTIST" (the part that matches the channel is the artist) and a bare title.
 */
export const guessSongInfo = (video: YoutubeVideo): SongInfo => {
  const fromChannel = channelArtist(video.channel);
  const title = withoutNoise(video.title);
  const parts = title
    .split("|")
    .map((part) => part.trim())
    .filter((part) => !isNoise(part));
  const dash = title.indexOf(" - ");

  let guess = { title: title.trim(), artist: fromChannel };
  if (parts.length > 1) {
    const artistPart = parts.find((part) => normalise(part) === normalise(fromChannel));
    guess = { title: parts.find((part) => part !== artistPart) ?? title, artist: fromChannel };
  } else if (dash > 0) {
    guess = { title: title.slice(dash + 3), artist: title.slice(0, dash) };
  }
  const songTitle = fixCaps(withoutQuotes(guess.title));
  const artist = fixCaps(guess.artist.trim());
  const language = vietnameseLetters.test(`${songTitle} ${artist}`.toLowerCase()) ? "vi" : "en";
  return { title: songTitle, artist, language };
};
