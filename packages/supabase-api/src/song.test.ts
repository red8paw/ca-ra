import { describe, expect, test } from "vitest";
import { songRowSchema } from "./dto";
import { toSong } from "./mappers";

const readyRow = {
  id: "5b0f6c1e-8d3a-4c2e-9f4b-2a6d1e7c3b90",
  youtube_video_id: "LSMDNL4n0kM",
  title: "Hai Triệu Năm",
  artist: "Đen",
  language: "vi",
  status: "ready",
  duration_seconds: 217,
  instrumental_path: "songs/5b0f6c1e/instrumental.mp3",
  original_path: "songs/5b0f6c1e/original.mp3",
  synced_lyrics_path: "songs/5b0f6c1e/synced-lyrics.v1.json",
  created_at: "2026-11-13T03:28:24.123456+00:00",
  updated_at: "2026-11-13T03:30:00+00:00",
  unknown_new_column: "ignored",
};

const processingRow = {
  ...readyRow,
  status: "processing",
  duration_seconds: null,
  instrumental_path: null,
  original_path: null,
  synced_lyrics_path: null,
};

describe("songRowSchema", () => {
  test.each([
    ["a ready row", readyRow],
    ["a processing row without files", processingRow],
  ])("accepts %s", (_, row) => {
    expect(songRowSchema.safeParse(row).success).toBe(true);
  });

  test.each([
    ["a ready row without a synced lyrics file", { ...readyRow, synced_lyrics_path: null }],
    ["a ready row without a duration", { ...readyRow, duration_seconds: null }],
    ["an unknown status", { ...readyRow, status: "deleted" }],
    ["an unknown language", { ...readyRow, language: "ja" }],
    ["a malformed YouTube id", { ...readyRow, youtube_video_id: "not-an-id" }],
    ["a timestamp without a time zone", { ...readyRow, created_at: "2026-11-13T03:28:24" }],
  ])("rejects %s", (_, row) => {
    expect(songRowSchema.safeParse(row).success).toBe(false);
  });
});

describe("toSong", () => {
  test("maps a ready row to the domain model", () => {
    const song = toSong(songRowSchema.parse(readyRow));

    expect(song).toEqual({
      id: readyRow.id,
      youtubeVideoId: "LSMDNL4n0kM",
      title: "Hai Triệu Năm",
      artist: "Đen",
      language: "vi",
      status: "ready",
      durationSeconds: 217,
      thumbnailUrl: "https://i.ytimg.com/vi/LSMDNL4n0kM/mqdefault.jpg",
      createdAt: new Date("2026-11-13T03:28:24.123Z"),
      updatedAt: new Date("2026-11-13T03:30:00Z"),
    });
  });

  test("a processing song has no duration", () => {
    const song = toSong(songRowSchema.parse(processingRow));

    expect(song.status).toBe("processing");
    expect(song).not.toHaveProperty("durationSeconds");
  });
});
