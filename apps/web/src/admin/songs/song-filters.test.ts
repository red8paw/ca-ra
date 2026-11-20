import type { AdminSong, JobStatus, SongStage } from "@ca-ra/supabase-api";
import { expect, test } from "vitest";
import { matchesFilter, songFilters, type SongFilter } from "./song-filters";

const song = (stage: SongStage, status: JobStatus | null): AdminSong => ({
  id: "1",
  youtubeVideoId: "gq5rusq-u2s",
  title: "t",
  artist: "a",
  language: "vi",
  durationSeconds: null,
  thumbnail: { src: "", srcSet: "", fallbackSrcSet: "", width: 320, height: 180 },
  stage,
  currentJob: status && { status, error: null },
  publishedAt: null,
  updatedAt: new Date(),
});

test.each<[SongStage, JobStatus | null, SongFilter[]]>([
  ["audio", "queued", ["all", "active"]],
  ["audio", "running", ["all", "active"]],
  ["lyrics", "failed", ["all", "failed"]],
  ["alignment", null, ["all"]],
  ["review", null, ["all", "review"]],
  ["published", null, ["all", "published"]],
])("a %s song with a %s job is in %j", (stage, status, filters) => {
  expect(songFilters.filter((f) => matchesFilter(song(stage, status), f))).toEqual(filters);
});
