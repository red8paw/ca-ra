import { describe, expect, test } from "vitest";
import { publishedSongRowSchema, userMetadataSchema } from "./dto";
import { toProfile, toSong } from "./mappers";

const publishedRow = {
  id: "VNA0M1811249",
  title: "Hai Triệu Năm",
  artist: "Đen",
  language: "vi",
  duration_seconds: 217,
  cover_path: "VNA0M1811249/cover.jpg",
  published_at: "2026-11-13T03:28:24.123456+00:00",
  lyrics: "not selected by this query, so stripped",
};

describe("publishedSongRowSchema", () => {
  test("accepts a published song and strips columns it doesn't know", () => {
    const parsed = publishedSongRowSchema.parse(publishedRow);

    expect(parsed).not.toHaveProperty("lyrics");
  });

  test.each([
    ["without a duration", { ...publishedRow, duration_seconds: null }],
    ["without a publish date", { ...publishedRow, published_at: null }],
    ["without a cover", { ...publishedRow, cover_path: null }],
    ["with an unknown language", { ...publishedRow, language: "ja" }],
    ["with an id that isn't an ISRC", { ...publishedRow, id: "4e85bfd1-0e9a-441a-8486" }],
    ["with a lower-case ISRC", { ...publishedRow, id: "vna0m1811249" }],
    ["with a timestamp without a time zone", { ...publishedRow, published_at: "2026-11-13T03:28" }],
  ])("rejects a row %s", (_, row) => {
    expect(publishedSongRowSchema.safeParse(row).success).toBe(false);
  });
});

test("toSong maps names, dates and the cover link", () => {
  const coverUrl = (path: string) => `https://files.test/${path}?signed`;

  expect(toSong(publishedSongRowSchema.parse(publishedRow), coverUrl)).toEqual({
    id: "VNA0M1811249",
    title: "Hai Triệu Năm",
    artist: "Đen",
    language: "vi",
    durationSeconds: 217,
    coverUrl: "https://files.test/VNA0M1811249/cover.jpg?signed",
    publishedAt: new Date("2026-11-13T03:28:24.123Z"),
  });
});

const profileRow = { id: "4e85bfd1-0e9a-441a-8486-c6f0054edaf2", role: "user" } as const;
const photo = "https://lh3.googleusercontent.com/a/photo=s96-c";

// D78: Google's metadata is outside data. A bad value hides the name or photo, never breaks sign-in.
test.each([
  ["both", { full_name: "Sam Doan", avatar_url: photo }, "Sam Doan", photo],
  ["neither (a test user)", {}, null, null],
  ["a blank name", { full_name: "  " }, null, null],
  [
    "a photo that isn't https",
    { full_name: "Sam Doan", avatar_url: "http://x.dev/a.png" },
    "Sam Doan",
    null,
  ],
  ["wrong types", { full_name: 42, avatar_url: ["x"] }, null, null],
])("toProfile with %s from Google", (_, metadata, name, avatarUrl) => {
  expect(toProfile(profileRow, userMetadataSchema.parse(metadata))).toEqual({
    ...profileRow,
    name,
    avatarUrl,
  });
});
