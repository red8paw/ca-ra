import { expect, test } from "vitest";
import { parseYouTubeVideoId } from "./youtube-video-id";

test.each([
  ["a bare id", "dQw4w9WgXcQ", "dQw4w9WgXcQ"],
  ["spaces around", "  dQw4w9WgXcQ ", "dQw4w9WgXcQ"],
  ["a watch link", "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ"],
  [
    "a watch link with more params",
    "https://youtube.com/watch?list=x&v=dQw4w9WgXcQ&t=42",
    "dQw4w9WgXcQ",
  ],
  ["a link without https", "youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ"],
  ["a mobile link", "https://m.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ"],
  ["a YouTube Music link", "https://music.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ"],
  ["a short link", "https://youtu.be/dQw4w9WgXcQ?si=abc", "dQw4w9WgXcQ"],
  ["a shorts link", "https://www.youtube.com/shorts/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
  ["empty", "", null],
  ["a song title", "Hẹn Một Mai", null],
  ["an id too short", "dQw4w9WgXc", null],
  ["another site", "https://vimeo.com/watch?v=dQw4w9WgXcQ", null],
  ["a look-alike host", "https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ", null],
  ["a watch link without v", "https://www.youtube.com/watch", null],
  ["a channel link", "https://www.youtube.com/@sontungmtp", null],
])("%s", (_, input, expected) => {
  expect(parseYouTubeVideoId(input)).toBe(expected);
});
