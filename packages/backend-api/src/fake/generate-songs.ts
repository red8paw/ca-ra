import { searchSong } from "./seed";

// Made-up songs for search at scale (D44): real-looking words, no real lyrics. Words like
// "lạc", "trôi" and "em" also appear in the real seed songs, so they must still rank first.
const viWords = (
  "anh em yêu nhớ thương mưa nắng gió đêm ngày chiều sáng trăng sao biển sông phố đường nhà quê " +
  "hương lạc trôi đi về đến xa gần mãi chờ đợi hẹn hứa buồn vui khóc cười tim tình mơ giấc ước đời " +
  "người ta mình cũng vẫn còn không chẳng đã sẽ đang một hai ba bốn trời đất mây hoa lá cây bóng " +
  "dáng câu chuyện bài hát lời ru ngọt đắng say tỉnh quên lối cũ mới đầu cuối bên nhau lặng thầm " +
  "phai nhạt đỏ xanh vàng trắng đen hồng ấm lạnh dở dang ngã tư đèn chiếc ô"
).split(" ");
const enWords = (
  "love heart night day rain sun light dark dream home road city sea fire cold you me we never " +
  "always forever again alone together falling running dancing waiting shape perfect someone like " +
  "sweet little lonely wild summer winter stars moon sky blue golden broken young old time slow " +
  "fast high low song sing hold let go stay back down over tonight"
).split(" ");
const nameParts = (
  "Minh Thảo Đức Hà Linh Tùng Phúc Quân Vy Ngân Bảo Khánh Trang Hoàng Nam Mai Đạt Hùng Lan My Sky " +
  "Lee Kai Jay Rose Blue Nova Luna"
).split(" ");

const titleCase = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/** Seeded random numbers in [0, 1) (mulberry32): the same seed gives the same songs. */
const createRandom = (seed: number) => {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** `count` published song rows, with about 1.8 KB of lyrics each (the median in D29). */
export const generateSongs = (count: number, seed = 1) => {
  const random = createRandom(seed);
  const between = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));
  const pick = (items: readonly string[]) => items[Math.floor(random() * items.length)] ?? "";
  const words = (items: readonly string[], min: number, max: number) =>
    Array.from({ length: between(min, max) }, () => pick(items));
  const chars = (alphabet: string, length: number) =>
    Array.from({ length }, () => alphabet.charAt(Math.floor(random() * alphabet.length))).join("");
  const hex = (length: number) => chars("0123456789abcdef", length);

  const lyricsFrom = (vocabulary: readonly string[]) => {
    const lines: string[] = [];
    // The length of lines.join("\n"), kept as we go: joining on every pass took ~2 s for 5000 songs (D60).
    let length = -1;
    const add = (line: string) => {
      lines.push(line);
      length += line.length + 1;
    };
    while (length < 1800) {
      add(titleCase(words(vocabulary, 5, 9).join(" ")));
      if (lines.length % 5 === 4) add(""); // verses of 4 lines
    }
    return lines.join("\n");
  };

  return Array.from({ length: count }, () => {
    const language = random() < 0.7 ? "vi" : "en";
    const vocabulary = language === "vi" ? viWords : enWords;
    return {
      ...searchSong(
        // A v4 UUID: version 4, variant 8.
        `${hex(8)}-${hex(4)}-4${hex(3)}-8${hex(3)}-${hex(12)}`,
        chars("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-", 11),
        words(vocabulary, 1, 4).map(titleCase).join(" "),
        words(nameParts, 1, 2).join(" "),
        language,
      ),
      lyrics: lyricsFrom(vocabulary),
    };
  });
};
