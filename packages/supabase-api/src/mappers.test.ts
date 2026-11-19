import { describe, expect, test } from "vitest";
import { adminSongRowSchema, publishedSongRowSchema, userMetadataSchema } from "./dto";
import { toAdminSong, toProfile, toSong } from "./mappers";

const publishedRow = {
  id: "4e85bfd1-0e9a-441a-8486-c6f0054edaf2",
  youtube_video_id: "LSMDNL4n0kM",
  title: "Hai Triệu Năm",
  artist: "Đen",
  language: "vi",
  duration_seconds: 217,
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
    ["with an unknown language", { ...publishedRow, language: "ja" }],
    ["with a malformed YouTube id", { ...publishedRow, youtube_video_id: "not-an-id" }],
    ["with a timestamp without a time zone", { ...publishedRow, published_at: "2026-11-13T03:28" }],
  ])("rejects a row %s", (_, row) => {
    expect(publishedSongRowSchema.safeParse(row).success).toBe(false);
  });
});

test("toSong maps names, dates and the thumbnail", () => {
  expect(toSong(publishedSongRowSchema.parse(publishedRow))).toEqual({
    id: publishedRow.id,
    youtubeVideoId: "LSMDNL4n0kM",
    title: "Hai Triệu Năm",
    artist: "Đen",
    language: "vi",
    durationSeconds: 217,
    thumbnail: {
      src: "https://i.ytimg.com/vi/LSMDNL4n0kM/mqdefault.jpg",
      srcSet:
        "https://i.ytimg.com/vi/LSMDNL4n0kM/mqdefault.jpg 320w, https://i.ytimg.com/vi/LSMDNL4n0kM/hqdefault.jpg 480w, https://i.ytimg.com/vi/LSMDNL4n0kM/sddefault.jpg 640w",
      fallbackSrcSet:
        "https://i.ytimg.com/vi/LSMDNL4n0kM/mqdefault.jpg 320w, https://i.ytimg.com/vi/LSMDNL4n0kM/hqdefault.jpg 480w",
      width: 320,
      height: 180,
    },
    publishedAt: new Date("2026-11-13T03:28:24.123Z"),
  });
});

describe("toAdminSong", () => {
  const adminRow = {
    ...publishedRow,
    duration_seconds: null,
    published_at: null,
    updated_at: "2026-11-13T03:30:00+00:00",
    stage: "lyrics",
    current_job_status: "failed",
    current_job_error: "No lyrics found",
  };

  test("groups the current job", () => {
    const song = toAdminSong(adminSongRowSchema.parse(adminRow));

    expect(song).toMatchObject({
      stage: "lyrics",
      durationSeconds: null,
      publishedAt: null,
      currentJob: { status: "failed", error: "No lyrics found" },
    });
  });

  test("no job for the current stage → currentJob is null", () => {
    const row = { ...adminRow, stage: "review", current_job_status: null, current_job_error: null };

    expect(toAdminSong(adminSongRowSchema.parse(row)).currentJob).toBeNull();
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
