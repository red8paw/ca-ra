import { describe, expect, test } from "vitest";
import type { SongRequestRow, SongRow } from "../dto";
import { stageOf, toOpenRequestRows } from "./views";

const empty: SongRow = {
  id: "4e85bfd1-0e9a-441a-8486-c6f0054edaf2",
  youtube_video_id: "LSMDNL4n0kM",
  title: "Hai Triệu Năm",
  artist: "Đen",
  language: "vi",
  duration_seconds: null,
  original_audio_path: null,
  instrumental_path: null,
  vocals_path: null,
  lyrics: null,
  synced_lyrics_path: null,
  published_at: null,
  created_at: "2026-11-01T09:00:00+00:00",
  updated_at: "2026-11-01T09:00:00+00:00",
};
const audio = {
  duration_seconds: 217,
  original_audio_path: "a/original.mp3",
  instrumental_path: "a/instrumental.mp3",
  vocals_path: "a/vocals.mp3",
};
const lyrics = { lyrics: "Anh cô đơn giữa tinh không này" };
const synced = { synced_lyrics_path: "a/karaoke.json" };

describe("stageOf: the first step whose output is missing", () => {
  test.each([
    ["nothing done", {}, "audio"],
    ["audio without vocals", { ...audio, vocals_path: null }, "audio"],
    ["audio done", audio, "lyrics"],
    ["lyrics typed before audio finished", lyrics, "audio"],
    ["audio + lyrics", { ...audio, ...lyrics }, "alignment"],
    ["everything", { ...audio, ...lyrics, ...synced }, "review"],
    [
      "published",
      { ...audio, ...lyrics, ...synced, published_at: "2026-11-02T09:00:00+00:00" },
      "published",
    ],
  ])("%s → %s", (_, changes, stage) => {
    expect(stageOf({ ...empty, ...changes })).toBe(stage);
  });
});

describe("toOpenRequestRows", () => {
  const request = (videoId: string, createdAt: string): SongRequestRow => ({
    id: crypto.randomUUID(),
    youtube_video_id: videoId,
    requested_by: crypto.randomUUID(),
    created_at: createdAt,
  });

  test("groups by video, counts, and hides videos that already have a song", () => {
    const rows = toOpenRequestRows(
      [
        request("HrkPWpB4JFg", "2026-11-01T09:12:00+00:00"),
        request("HrkPWpB4JFg", "2026-11-01T09:10:00+00:00"),
        request("LSMDNL4n0kM", "2026-11-01T09:11:00+00:00"),
      ],
      [empty],
    );

    expect(rows).toEqual([
      {
        youtube_video_id: "HrkPWpB4JFg",
        request_count: 2,
        first_requested_at: "2026-11-01T09:10:00+00:00",
        last_requested_at: "2026-11-01T09:12:00+00:00",
      },
    ]);
  });
});
