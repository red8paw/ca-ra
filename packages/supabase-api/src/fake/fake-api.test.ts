import { describe, expect, test } from "vitest";
import { createFakeApi } from ".";

const asUser = () => createFakeApi({ signedInAs: "user" });
const asAdmin = () => createFakeApi({ signedInAs: "admin" });

describe("auth", () => {
  test("signed out: no profile, and every read is rejected", async () => {
    const api = createFakeApi();

    expect(await api.getCurrentProfile()).toBeNull();
    await expect(api.listSongs()).rejects.toMatchObject({ code: "unauthenticated" });
  });

  test("signIn signs in as the user, signOut signs out", async () => {
    const api = createFakeApi();

    await api.signIn();
    expect(await api.getCurrentProfile()).toMatchObject({ role: "user" });

    await api.signOut();
    expect(await api.getCurrentProfile()).toBeNull();
  });
});

describe("songs", () => {
  test("a user sees only ready songs; an admin also sees processing ones", async () => {
    const userSongs = await asUser().listSongs();
    const adminSongs = await asAdmin().listSongs();

    expect(userSongs.map((s) => s.status)).toEqual(["ready", "ready"]);
    expect(adminSongs.map((s) => s.status)).toContain("processing");
  });

  test("a user can't open a processing song", async () => {
    const processing = (await asAdmin().listSongs()).find((s) => s.status === "processing");

    await expect(asUser().getSong(processing?.id ?? "")).rejects.toMatchObject({
      code: "not_found",
    });
  });

  test("playback sources point at the CDN", async () => {
    const api = asUser();
    const [song] = await api.listSongs();

    const sources = await api.getPlaybackSources(song?.id ?? "");

    expect(sources.syncedLyricsUrl).toMatch(/^https:\/\/.+\/karaoke\.json$/);
  });

  test("lyrics text only for songs the user can see", async () => {
    const songs = await asUser().listSongs();
    const lyrics = await asUser().listSongLyrics();

    expect(lyrics.map((l) => l.songId).sort()).toEqual(songs.map((s) => s.id).sort());
  });
});

describe("song requests", () => {
  test("a user requests a new song: pending, title unknown", async () => {
    const request = await asUser().requestSong("dQw4w9WgXcQ");

    expect(request).toMatchObject({ status: "pending", title: null, songId: null });
  });

  test.each([
    ["already requested", "nHxXzMDmSEQ", "conflict"],
    ["already in the catalog", "LSMDNL4n0kM", "conflict"],
    ["not a YouTube id", "https://youtu.be/x", "invalid_input"],
  ])("rejects a request when %s", async (_, youtubeVideoId, code) => {
    await expect(asUser().requestSong(youtubeVideoId)).rejects.toMatchObject({ code });
  });

  test("only an admin can list, approve or reject requests, or list jobs", async () => {
    const api = asUser();
    const input = { requestId: "any", title: "t", artist: "a", language: "vi" } as const;

    await expect(api.listSongRequests()).rejects.toMatchObject({ code: "forbidden" });
    await expect(api.approveSongRequest(input)).rejects.toMatchObject({ code: "forbidden" });
    await expect(api.rejectSongRequest("any")).rejects.toMatchObject({ code: "forbidden" });
    await expect(api.listJobs()).rejects.toMatchObject({ code: "forbidden" });
  });

  test("approving creates a processing song and a queued job", async () => {
    const api = asAdmin();
    const pending = (await api.listSongRequests()).find((r) => r.title === null);
    const requestId = pending?.id ?? "";

    const song = await api.approveSongRequest({
      requestId,
      title: "Hey Saigon",
      artist: "Thành Luke",
      language: "vi",
    });

    expect(song).toMatchObject({ status: "processing", youtubeVideoId: "HrkPWpB4JFg" });
    expect(await api.listJobs()).toContainEqual(
      expect.objectContaining({ songId: song.id, status: "queued" }),
    );
    expect((await api.listSongRequests()).find((r) => r.id === requestId)).toMatchObject({
      status: "approved",
      songId: song.id,
      title: "Hey Saigon",
    });
    await expect(api.rejectSongRequest(requestId)).rejects.toMatchObject({ code: "conflict" });
  });

  test("each fake starts from fresh data", async () => {
    await asUser().requestSong("dQw4w9WgXcQ");

    await expect(asUser().requestSong("dQw4w9WgXcQ")).resolves.toMatchObject({
      status: "pending",
    });
  });
});
