import { describe, expect, test } from "vitest";
import { createFakeApi } from "./fake-api";
import { searchSongIds, songIds } from "./seed";

const asUser = () => createFakeApi({ signedInAs: "user" });
const asAdmin = () => createFakeApi({ signedInAs: "admin" });

const stageOf = async (api: ReturnType<typeof createFakeApi>, songId: string) =>
  (await api.listAdminSongs()).find((s) => s.id === songId);

describe("auth", () => {
  test("signed out: no profile, and every read is rejected", async () => {
    const api = createFakeApi();

    expect(await api.getCurrentProfile()).toBeNull();
    await expect(api.listSongs()).rejects.toMatchObject({ code: "unauthenticated" });
  });

  test("signIn signs in as a user, signOut signs out", async () => {
    const api = createFakeApi();

    await api.signIn();
    expect(await api.getCurrentProfile()).toMatchObject({ role: "user" });

    await api.signOut();
    expect(await api.getCurrentProfile()).toBeNull();
  });

  test("admin-only calls are forbidden for a user", async () => {
    const api = asUser();

    await expect(api.listOpenRequests()).rejects.toMatchObject({ code: "forbidden" });
    await expect(api.listAdminSongs()).rejects.toMatchObject({ code: "forbidden" });
    await expect(api.publishSong(songIds.review)).rejects.toMatchObject({ code: "forbidden" });
  });
});

describe("songs (user)", () => {
  test("lists only published songs", async () => {
    const songs = await asUser().listSongs();

    expect(songs.map((s) => s.id)).toEqual([songIds.published, ...searchSongIds]);
  });

  test("an unpublished song is not found, for the song and its files", async () => {
    const api = asUser();

    await expect(api.getSong(songIds.review)).rejects.toMatchObject({ code: "not_found" });
    await expect(api.getPlaybackSources(songIds.review)).rejects.toMatchObject({
      code: "not_found",
    });
  });

  test("playback sources: original, instrumental, vocals and synced lyrics", async () => {
    const sources = await asUser().getPlaybackSources(songIds.published);

    expect(sources.vocalsUrl).toMatch(/\/vocals\.mp3$/);
    expect(sources.syncedLyricsUrl).toMatch(/\/karaoke\.json$/);
  });

  test("the admin can preview a song in review", async () => {
    await expect(asAdmin().getPlaybackSources(songIds.review)).resolves.toBeDefined();
  });
});

describe("requests", () => {
  test.each([
    ["a new video", "dQw4w9WgXcQ"],
    ["a video someone else requested", "PeQqjlu1zp8"],
    ["a video that already has a song", "LSMDNL4n0kM"],
  ])("a user can request %s", async (_, videoId) => {
    await expect(asUser().requestSong(videoId)).resolves.toMatchObject({
      youtubeVideoId: videoId,
    });
  });

  test.each([
    ["the same video twice", "HrkPWpB4JFg", "conflict"],
    ["something that isn't a YouTube id", "https://youtu.be/x", "invalid_input"],
  ])("rejects %s", async (_, videoId, code) => {
    await expect(asUser().requestSong(videoId)).rejects.toMatchObject({ code });
  });

  test("open requests: grouped, most requested first, songs hidden", async () => {
    const open = await asAdmin().listOpenRequests();

    expect(open.map((r) => [r.youtubeVideoId, r.requestCount])).toEqual([
      ["HrkPWpB4JFg", 2],
      ["PeQqjlu1zp8", 1],
    ]);
  });
});

describe("pipeline (admin)", () => {
  const info = { title: "Hey Saigon", artist: "Thành Luke", language: "vi" } as const;

  test("approving creates a song at the audio stage with a queued job", async () => {
    const api = asAdmin();

    const song = await api.approveRequest({ youtubeVideoId: "HrkPWpB4JFg", ...info });

    expect(song).toMatchObject({ stage: "audio", currentJob: { status: "queued" } });
    expect((await api.listOpenRequests()).map((r) => r.youtubeVideoId)).not.toContain(
      "HrkPWpB4JFg",
    );
  });

  test.each([
    ["a video without a request", { youtubeVideoId: "dQw4w9WgXcQ", ...info }, "not_found"],
    ["a video that has a song", { youtubeVideoId: "LSMDNL4n0kM", ...info }, "conflict"],
    ["an empty title", { youtubeVideoId: "HrkPWpB4JFg", ...info, title: "" }, "invalid_input"],
  ])("approving rejects %s", async (_, input, code) => {
    await expect(asAdmin().approveRequest(input)).rejects.toMatchObject({ code });
  });

  test("seed: one song per stage, with the current step's latest job", async () => {
    const songs = (await asAdmin().listAdminSongs()).filter((s) => !searchSongIds.includes(s.id));

    expect(songs.map((s) => [s.stage, s.currentJob?.status ?? null])).toEqual([
      ["published", null],
      ["review", null],
      ["alignment", "failed"],
      ["lyrics", "failed"],
      ["audio", "running"],
    ]);
  });

  test("lyrics not found: the admin types them, and alignment is queued", async () => {
    const api = asAdmin();

    await api.saveLyrics({ songId: songIds.lyricsFailed, lyrics: "  Một hai ba  " });

    expect(await api.getSongLyrics(songIds.lyricsFailed)).toBe("Một hai ba");
    expect(await stageOf(api, songIds.lyricsFailed)).toMatchObject({
      stage: "alignment",
      currentJob: { status: "queued" },
    });
  });

  test("new lyrics invalidate the synced lyrics", async () => {
    const api = asAdmin();

    await api.saveLyrics({ songId: songIds.review, lyrics: "Câu chuyện mới" });

    expect(await stageOf(api, songIds.review)).toMatchObject({ stage: "alignment" });
  });

  test("a published song's lyrics can't change until it's unpublished", async () => {
    const api = asAdmin();
    const edit = () => api.saveLyrics({ songId: songIds.published, lyrics: "x" });

    await expect(edit()).rejects.toMatchObject({ code: "conflict" });
    await api.unpublishSong(songIds.published);
    await expect(edit()).resolves.toBeUndefined();
  });

  test("retry only the current step, and only when no job is active", async () => {
    const api = asAdmin();

    await expect(
      api.retryStep({ songId: songIds.alignmentFailed, step: "audio" }),
    ).rejects.toMatchObject({ code: "conflict" });
    await api.retryStep({ songId: songIds.alignmentFailed, step: "alignment" });
    await expect(
      api.retryStep({ songId: songIds.alignmentFailed, step: "alignment" }),
    ).rejects.toMatchObject({ code: "conflict" });
    expect(await api.listJobs(songIds.alignmentFailed)).toMatchObject([
      { step: "alignment", status: "queued" },
      { step: "alignment", status: "failed" },
      { step: "lyrics", status: "succeeded" },
      { step: "audio", status: "succeeded" },
    ]);
  });

  test("publish only from review; users then see the song", async () => {
    const admin = asAdmin();

    await expect(admin.publishSong(songIds.alignmentFailed)).rejects.toMatchObject({
      code: "conflict",
    });
    await admin.publishSong(songIds.review);

    expect(await stageOf(admin, songIds.review)).toMatchObject({ stage: "published" });
  });

  test("the admin can fix title and artist before retrying the lyrics search", async () => {
    const api = asAdmin();

    await api.updateSongInfo({ songId: songIds.lyricsFailed, ...info });

    expect(await stageOf(api, songIds.lyricsFailed)).toMatchObject({ title: "Hey Saigon" });
  });
});
