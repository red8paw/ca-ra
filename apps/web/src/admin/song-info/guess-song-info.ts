import type { SongInfo } from "@ca-ra/supabase-api";
import { normalise } from "../../search/normalise";
import type { YoutubeVideo } from "./youtube-video";

// Words about the upload, not the song: "(Official Music Video)", "| M/V |", "[4K Remaster]".
const noiseWords =
  /\b(offici?al|music|lyrics?|video|audio|m\/v|mv|visualizer|4k|hd|remaster(ed)?)\b/gi;
const isNoise = (text: string) => text.replace(noiseWords, "").replace(/[\s()[\]-]/g, "") === "";
// At the start or end of a part, only words that are never a song's name: "MV 4K Lá Thư…", "… Official MV".
const edgeNoise =
  /^((offici?al|mv|m\/v|4k|hd|lyrics?)\s+)+|(\s+(offici?al|mv|m\/v|4k|hd|lyrics?))+$/gi;

// "Orange x Khói", "Brooks & Dunn": several performers, so likely the artist part. Not "ft.": a title has it too.
const collab = /\s(x|&)\s/i;
const performers = /\s+(?:x|&|ft\.?|feat\.?)\s+|,\s*/i;
const feature = /\s+((ft|feat)\.?\s.*)$/i;

// "Sơn Tùng M-TP Official", "AdeleVEVO", "Tuấn Ngọc - Topic" → the artist's name.
const channelArtist = (channel: string) =>
  channel
    .replace(/\s*-\s*Topic$/i, "")
    .replace(/VEVO$/, "")
    .replace(/\bofficial\b/gi, "")
    .trim();

// The part's first performer is a whole word group of the channel's name: "ĐạtG x DuUyên" and "DatG Music".
const matchesChannel = (part: string, channel: string) => {
  const first = normalise(part.split(performers)[0] ?? "").trim();
  const name = normalise(channelArtist(channel));
  return (
    first !== "" &&
    name !== "" &&
    (` ${name} `.includes(` ${first} `) || ` ${first} `.includes(` ${name} `))
  );
};

const withoutQuotes = (text: string) => text.trim().replace(/^['"‘“](.*)['"’”]$/u, "$1");

// "LẠC TRÔI" → "Lạc Trôi". Mixed case is the uploader's choice ("TRANG x KHOA VŨ"): kept.
const fixCaps = (text: string) =>
  text === text.toUpperCase() && text !== text.toLowerCase()
    ? text.toLowerCase().replace(/(^|\s)\p{Ll}/gu, (wordStart) => wordStart.toUpperCase())
    : text;

// One letter only Vietnamese uses, or two accented vowels ("Cà Phê"; "Beyoncé" has one).
const vietnameseLetter = /[ăđơư]|[ạảẹẻẽịỉĩọỏụủũỳỵỷỹ]|[ấầẩẫậắằẳẵặếềểễệốồổỗộớờởỡợứừửữự]/u;
const accentedVowel = /[àáâãèéêìíòóôõùúý]/gu;
const isVietnamese = ({ title, channel }: YoutubeVideo) =>
  vietnameseLetter.test(`${title} ${channel}`.toLowerCase()) ||
  (title.toLowerCase().match(accentedVowel)?.length ?? 0) >= 2;

/**
 * D59: a first guess at the song from its YouTube title and channel, for the admin to check. The title is cut into
 * parts at "-", "|" and " / "; noise and brackets go. The artist is the part that matches the channel, else one with
 * several performers, else the first ("Artist - Title") or the second ("TITLE | ARTIST"); the title is the first
 * other part. A "ft. X" after the song's name moves to the artist. Scored on 200 real videos: the samples test.
 */
export const guessSongInfo = (video: YoutubeVideo): SongInfo => {
  const text = video.title
    // "(feat. X)" → "feat. X": the feature stays, its brackets go.
    .replace(/[([]((ft|feat)\b[^)\]]*)[)\]]/gi, "$1")
    // Every other bracket: "(Official MV)", "(Live in Budapest)", "(OST …)". Not "(S)TRONG" or "(G)I-DLE".
    .replace(/\s*[([【「][^)\]】」]*[)\]】」](?=\s|$)/gu, "")
    .replace(/\s+[–—]\s+/g, " - ");
  const titleFirst = /^[^-]*?(\||\s\/\s)/.test(text);
  const parts = text
    .split(/\s*\|+\s*|\s+\/\/?\s+|\s+-\s+/)
    .map((part) => part.replace(edgeNoise, "").trim())
    .filter((part) => !isNoise(part));

  const fromChannel = channelArtist(video.channel);
  let title = parts[0] ?? text;
  let artist = fromChannel;
  if (parts.length > 1) {
    const scores = parts.map((part): number =>
      matchesChannel(part, video.channel) ? 2 : collab.test(part) ? 1 : 0,
    );
    const top = Math.max(...scores);
    const artistIndex = top > 0 ? scores.indexOf(top) : titleFirst ? 1 : 0;
    artist = parts[artistIndex] ?? fromChannel;
    title = parts.find((_, index) => index !== artistIndex) ?? text;
  }
  const featured = feature.exec(title)?.[1];
  if (featured) {
    title = title.replace(feature, "");
    artist = `${artist} ${featured}`;
  }
  // "Bolero" after a singer's name is the genre, not the name: "Huỳnh Thật Bolero".
  artist = artist.replace(/\s+bolero$/i, "").trim();
  // The channel writes its own name best: "SƠN TÙNG M-TP" → "Sơn Tùng M-TP", not "Sơn Tùng M-tp".
  artist = artist.toLowerCase() === fromChannel.toLowerCase() ? fromChannel : fixCaps(artist);
  const language = isVietnamese(video) ? "vi" : "en";
  return { title: fixCaps(withoutQuotes(title)), artist, language };
};
