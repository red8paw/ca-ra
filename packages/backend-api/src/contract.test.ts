import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { z } from "zod";
import type { Api } from "./api";
import type { SongAccess } from "./r2/files-handler";
import { createFakeApi, createFakeDb } from "./fake/fake-api";
import { songIds } from "./fake/seed";
import {
  connectTestProject,
  testEnv,
  testVideoId,
  type TestProject,
} from "./supabase/test-project";
import type { TestEnv } from "./supabase/test-users";
import { supabaseSongAccess } from "./supabase/song-access";

// D45: the same tests on the fake and on the real Supabase project, so the RLS rules are proven
// through the real API and the fake can't drift from them. Rule numbers: D46.

type Session = { user: Api; admin: Api; signedOut: Api };

type Backend = {
  name: string;
  /** The seed's YouTube ids; the real project uses made-up ones. */
  video: (seedVideoId: string) => string;
  connect: () => Promise<Session>;
  reset: () => Promise<void>;
  clear: () => Promise<void>;
};

const fakeBackend = (): Backend => {
  // One database, like the real project: what the admin does, the user sees.
  const session = (): Session => {
    const db = createFakeDb();
    return {
      user: createFakeApi({ signedInAs: "user", db }),
      admin: createFakeApi({ signedInAs: "admin", db }),
      signedOut: createFakeApi({ db }),
    };
  };
  let current = session();
  return {
    name: "fake",
    video: (id) => id,
    // Getters, so every test gets a fresh fake.
    connect: async () => ({
      get user() {
        return current.user;
      },
      get admin() {
        return current.admin;
      },
      get signedOut() {
        return current.signedOut;
      },
    }),
    reset: async () => {
      current = session();
    },
    clear: async () => {},
  };
};

// One connection for the whole file: signing in three users takes a few requests.
let project: Promise<TestProject> | undefined;
const connect = (env: TestEnv) => (project ??= connectTestProject(env));

const supabaseBackend = (env: TestEnv): Backend => ({
  name: "supabase",
  video: testVideoId,
  connect: () => connect(env),
  reset: async () => (await connect(env)).reset(),
  clear: async () => (await connect(env)).clear(),
});

// INTERVIEW: one suite, two backends. Real Supabase proves RLS; the fake run proves the fake matches it. No secrets (fork PR) → fake only.
const backends = [fakeBackend(), ...(testEnv ? [supabaseBackend(testEnv)] : [])];

const info = { title: "[test] Hey Saigon", artist: "Thành Luke", language: "vi" } as const;

const adminActions: [string, (api: Api) => Promise<unknown>][] = [
  ["approveRequest", (api) => api.approveRequest({ youtubeVideoId: "HrkPWpB4JFg", ...info })],
  ["updateSongInfo", (api) => api.updateSongInfo({ songId: songIds.review, ...info })],
  ["saveLyrics", (api) => api.saveLyrics({ songId: songIds.review, lyrics: "x" })],
  ["saveSyncedLyrics", (api) => api.saveSyncedLyrics({ songId: songIds.review, syncedLyrics: {} })],
  ["retryStep", (api) => api.retryStep({ songId: songIds.alignmentFailed, step: "alignment" })],
  ["stopJob", (api) => api.stopJob(songIds.audioRunning)],
  ["publishSong", (api) => api.publishSong(songIds.review)],
  ["unpublishSong", (api) => api.unpublishSong(songIds.published)],
];

describe.each(backends)("$name", (backend) => {
  let api: Session;
  const video = backend.video;

  beforeAll(async () => {
    api = await backend.connect();
  });
  beforeEach(() => backend.reset());
  afterAll(() => backend.clear());

  const adminSong = async (songId: string) =>
    (await api.admin.listAdminSongs()).find((s) => s.id === songId);

  describe("signed out (rules 1, 2)", () => {
    test("no profile", async () => {
      expect(await api.signedOut.getCurrentProfile()).toBeNull();
    });

    test.each<[string, (api: Api) => Promise<unknown>]>([
      ["songs", (a) => a.listSongs()],
      ["a published song", (a) => a.getSong(songIds.published)],
      ["its files", (a) => a.getPlaybackSources(songIds.published)],
      ["the admin songs", (a) => a.listAdminSongs()],
      ["the open requests", (a) => a.listOpenRequests()],
      ["an admin action", (a) => a.publishSong(songIds.review)],
      ["a new room", (a) => a.createRoom()],
      ["a queue", (a) => a.listQueue(songIds.published)],
    ])("can't read or call %s", async (_, call) => {
      await expect(call(api.signedOut)).rejects.toMatchObject({ code: "unauthenticated" });
    });
  });

  describe("user", () => {
    test("a new user gets the role user (rule 16)", async () => {
      expect(await api.user.getCurrentProfile()).toMatchObject({ role: "user" });
    });

    test("favourites: only the user's own, only songs they can see, twice is fine (rule 20)", async () => {
      await api.user.setFavorite({ songId: songIds.published, favorite: true });
      await api.user.setFavorite({ songId: songIds.published, favorite: true });
      expect(await api.user.listFavoriteSongIds()).toEqual([songIds.published]);
      expect(await api.admin.listFavoriteSongIds()).toEqual([]);
      // Another user's unstar deletes only their own row.
      await api.admin.setFavorite({ songId: songIds.published, favorite: false });
      expect(await api.user.listFavoriteSongIds()).toEqual([songIds.published]);

      await expect(
        api.user.setFavorite({ songId: songIds.review, favorite: true }),
      ).rejects.toMatchObject({ code: "forbidden" });

      await api.user.setFavorite({ songId: songIds.published, favorite: false });
      await api.user.setFavorite({ songId: songIds.published, favorite: false });
      expect(await api.user.listFavoriteSongIds()).toEqual([]);
    });

    // INTERVIEW: toContain only: order is NOT part of the contract (real sorts by published_at, the fake keeps seed order).
    test("lists only published songs (rule 4)", async () => {
      const ids = (await api.user.listSongs()).map((s) => s.id);

      expect(ids).toContain(songIds.published);
      expect(ids).not.toContain(songIds.review);
      expect(ids).not.toContain(songIds.audioRunning);
    });

    test("an unpublished song is not found, for the song and its files (rules 4, 9)", async () => {
      await expect(api.user.getSong(songIds.review)).rejects.toMatchObject({ code: "not_found" });
      await expect(api.user.getPlaybackSources(songIds.review)).rejects.toMatchObject({
        code: "not_found",
      });
    });

    test("playback sources: original, instrumental and synced lyrics", async () => {
      const sources = await api.user.getPlaybackSources(songIds.published);

      expect(sources.instrumentalUrl).toMatch(/\/instrumental\.mp3(\?|$)/);
      expect(sources.syncedLyricsUrl).toMatch(/\/karaoke\.json(\?|$)/);
    });

    test("admin lists are empty, not an error (rule 6)", async () => {
      expect(await api.user.listAdminSongs()).toEqual([]);
      expect(await api.user.listOpenRequests()).toEqual([]);
      expect(await api.user.listJobs(songIds.published)).toEqual([]);
    });

    // INTERVIEW: every admin action as a normal user → forbidden. This is the security proof: no backend of our own, RLS is the guard.
    test.each(adminActions)("%s is forbidden (rule 7)", async (_, call) => {
      await expect(call(api.user)).rejects.toMatchObject({ code: "forbidden" });
    });

    test.each([
      ["a new video", "dQw4w9WgXcQ"],
      ["a video someone else requested", "PeQqjlu1zp8"],
      ["a video that already has a song", "LSMDNL4n0kM"],
    ])("can request %s (rule 5)", async (_, videoId) => {
      await expect(api.user.requestSong(video(videoId))).resolves.toMatchObject({
        youtubeVideoId: video(videoId),
      });
    });

    test.each([
      ["the same video twice", video("HrkPWpB4JFg"), "conflict"],
      ["something that isn't a YouTube id", "https://youtu.be/x", "invalid_input"],
    ])("can't request %s (rule 5)", async (_, videoId, code) => {
      await expect(api.user.requestSong(videoId)).rejects.toMatchObject({ code });
    });
  });

  // The admin hosts, so the host can see songs that aren't published; the user is the guest.
  describe("rooms (rule 21)", () => {
    const queue = async (who: Api, roomId: string) =>
      (await who.listQueue(roomId)).map((item) => item.song.id);

    test("a guest sees the queue and adds songs only after joining; joining twice is fine", async () => {
      const room = await api.admin.createRoom();
      await api.admin.addToQueue({ roomId: room.id, songId: songIds.published });

      expect(await api.user.listQueue(room.id)).toEqual([]);
      await expect(
        api.user.addToQueue({ roomId: room.id, songId: songIds.published }),
      ).rejects.toMatchObject({ code: "forbidden" });

      await api.user.joinRoom(room.id);
      expect(await api.user.joinRoom(room.id)).toEqual(room);
      await api.admin.publishSong(songIds.review);
      await api.user.addToQueue({ roomId: room.id, songId: songIds.review });
      expect(await queue(api.user, room.id)).toEqual([songIds.published, songIds.review]);
      expect(await queue(api.admin, room.id)).toEqual([songIds.published, songIds.review]);
    });

    test("an unknown room is not found", async () => {
      await expect(api.user.joinRoom("00000000-0000-4000-8000-000000000000")).rejects.toMatchObject(
        { code: "not_found" },
      );
    });

    test.each([
      ["the host", "admin", songIds.review],
      ["a guest", "user", songIds.alignmentFailed],
    ] as const)("%s can't add a song that isn't published", async (_, who, songId) => {
      const room = await api.admin.createRoom();
      await api.user.joinRoom(room.id);

      await expect(api[who].addToQueue({ roomId: room.id, songId })).rejects.toMatchObject({
        code: "forbidden",
      });
    });

    test("only the host removes a song", async () => {
      const room = await api.admin.createRoom();
      await api.user.joinRoom(room.id);
      await api.user.addToQueue({ roomId: room.id, songId: songIds.published });
      const [item] = await api.user.listQueue(room.id);

      await api.user.removeFromQueue(item?.id ?? "");
      expect(await queue(api.user, room.id)).toEqual([songIds.published]);
      await api.admin.removeFromQueue(item?.id ?? "");
      expect(await queue(api.user, room.id)).toEqual([]);
    });

    test("a song is in the queue once; after it leaves, it can be added again (D74)", async () => {
      const room = await api.admin.createRoom();
      await api.user.joinRoom(room.id);
      await api.admin.addToQueue({ roomId: room.id, songId: songIds.published });

      await expect(
        api.user.addToQueue({ roomId: room.id, songId: songIds.published }),
      ).rejects.toMatchObject({ code: "conflict" });
      const [item] = await api.admin.listQueue(room.id);
      await api.admin.removeFromQueue(item?.id ?? "");
      await api.user.addToQueue({ roomId: room.id, songId: songIds.published });
      expect(await queue(api.user, room.id)).toEqual([songIds.published]);
    });

    test("a song unpublished while queued drops out, even for the admin", async () => {
      const room = await api.admin.createRoom();
      await api.admin.addToQueue({ roomId: room.id, songId: songIds.published });

      await api.admin.unpublishSong(songIds.published);

      expect(await api.admin.listQueue(room.id)).toEqual([]);
    });
  });

  describe("admin (rules 10–15)", () => {
    test("previews a song in review", async () => {
      await expect(api.admin.getPlaybackSources(songIds.review)).resolves.toBeDefined();
    });

    test("open requests: grouped, most requested first, songs hidden", async () => {
      const open = (await api.admin.listOpenRequests()).map((r) => [
        r.youtubeVideoId,
        r.requestCount,
      ]);

      expect(open).toEqual(
        expect.arrayContaining([
          [video("HrkPWpB4JFg"), 2],
          [video("PeQqjlu1zp8"), 1],
        ]),
      );
      expect(open.map(([id]) => id)).not.toContain(video("LSMDNL4n0kM"));
    });

    test("approving creates a song at the audio stage with a queued job", async () => {
      const song = await api.admin.approveRequest({
        youtubeVideoId: video("HrkPWpB4JFg"),
        ...info,
      });

      expect(song).toMatchObject({ stage: "audio", currentJob: { status: "queued" } });
      expect((await api.admin.listOpenRequests()).map((r) => r.youtubeVideoId)).not.toContain(
        video("HrkPWpB4JFg"),
      );
    });

    test.each([
      ["a video without a request", "dQw4w9WgXcQ", info, "not_found"],
      ["a video that has a song", "LSMDNL4n0kM", info, "conflict"],
      ["an empty title", "HrkPWpB4JFg", { ...info, title: "" }, "invalid_input"],
    ])("approving rejects %s", async (_, videoId, songInfo, code) => {
      await expect(
        api.admin.approveRequest({ youtubeVideoId: video(videoId), ...songInfo }),
      ).rejects.toMatchObject({ code });
    });

    test("sees every song, each with its stage and current job", async () => {
      const songs = await api.admin.listAdminSongs();
      const row = (id: string) => {
        const song = songs.find((s) => s.id === id);
        return [song?.stage, song?.currentJob?.status ?? null];
      };

      expect(Object.values(songIds).map(row)).toEqual([
        ["published", null],
        ["review", null],
        ["alignment", "failed"],
        ["lyrics", "failed"],
        ["audio", "running"],
      ]);
    });

    test("lyrics not found: the admin types them, and alignment is queued", async () => {
      await api.admin.saveLyrics({ songId: songIds.lyricsFailed, lyrics: "  Một hai ba  " });

      expect(await api.admin.getSongLyrics(songIds.lyricsFailed)).toBe("Một hai ba");
      expect(await adminSong(songIds.lyricsFailed)).toMatchObject({
        stage: "alignment",
        currentJob: { status: "queued" },
      });
    });

    test("lyrics saved while a job is active: conflict, and nothing changes", async () => {
      await api.admin.retryStep({ songId: songIds.lyricsFailed, step: "lyrics" });

      await expect(
        api.admin.saveLyrics({ songId: songIds.lyricsFailed, lyrics: "Một hai ba" }),
      ).rejects.toMatchObject({ code: "conflict" });
      expect(await api.admin.getSongLyrics(songIds.lyricsFailed)).toBeNull();
    });

    test("new lyrics clear the synced lyrics", async () => {
      await api.admin.saveLyrics({ songId: songIds.review, lyrics: "Câu chuyện mới" });

      expect(await adminSong(songIds.review)).toMatchObject({ stage: "alignment" });
    });

    test("empty lyrics are rejected", async () => {
      await expect(
        api.admin.saveLyrics({ songId: songIds.lyricsFailed, lyrics: "  \n " }),
      ).rejects.toMatchObject({ code: "invalid_input" });
    });

    test("a published song's lyrics can't change until it's unpublished", async () => {
      const edit = () => api.admin.saveLyrics({ songId: songIds.published, lyrics: "x" });

      await expect(edit()).rejects.toMatchObject({ code: "conflict" });
      await api.admin.unpublishSong(songIds.published);
      await expect(edit()).resolves.toBeUndefined();
    });

    test("retry only the current step, and only when no job is active", async () => {
      const retry = (step: "audio" | "alignment") =>
        api.admin.retryStep({ songId: songIds.alignmentFailed, step });

      await expect(retry("audio")).rejects.toMatchObject({ code: "conflict" });
      await retry("alignment");
      await expect(retry("alignment")).rejects.toMatchObject({ code: "conflict" });
      expect(await api.admin.listJobs(songIds.alignmentFailed)).toMatchObject([
        { step: "alignment", status: "queued" },
        { step: "alignment", status: "failed" },
        { step: "lyrics", status: "succeeded" },
        { step: "audio", status: "succeeded" },
      ]);
    });

    test("stopping fails the active job, so it can be retried (rule 13)", async () => {
      await api.admin.stopJob(songIds.audioRunning);

      expect(await adminSong(songIds.audioRunning)).toMatchObject({
        currentJob: { status: "failed", error: "Stopped by an admin" },
      });
      await expect(api.admin.stopJob(songIds.audioRunning)).rejects.toMatchObject({
        code: "conflict",
      });
      await api.admin.retryStep({ songId: songIds.audioRunning, step: "audio" });
    });

    test("publish only from review; unpublish only a published song", async () => {
      await expect(api.admin.publishSong(songIds.alignmentFailed)).rejects.toMatchObject({
        code: "conflict",
      });
      await api.admin.publishSong(songIds.review);
      expect(await adminSong(songIds.review)).toMatchObject({ stage: "published" });

      await expect(api.admin.unpublishSong(songIds.lyricsFailed)).rejects.toMatchObject({
        code: "conflict",
      });
    });

    test("new timings go to a new file; the song stays in review (rule 19)", async () => {
      const syncedLyrics = { version: "2.0", words: [], lines: [], metadata: { title: "t" } };
      const before = await api.admin.getPlaybackSources(songIds.review);

      await api.admin.saveSyncedLyrics({ songId: songIds.review, syncedLyrics });

      const after = await api.admin.getPlaybackSources(songIds.review);
      expect(after.syncedLyricsUrl).not.toBe(before.syncedLyricsUrl);
      expect(await (await fetch(after.syncedLyricsUrl)).json()).toEqual(syncedLyrics);
      expect(await adminSong(songIds.review)).toMatchObject({ stage: "review" });
    });

    test.each([
      ["a published song", songIds.published],
      ["a song still at a pipeline step", songIds.alignmentFailed],
    ])("timings can't change for %s (rule 19)", async (_, songId) => {
      await expect(
        api.admin.saveSyncedLyrics({ songId, syncedLyrics: { version: "2.0" } }),
      ).rejects.toMatchObject({ code: "conflict" });
    });

    test("fixes title and artist before retrying the lyrics search", async () => {
      await api.admin.updateSongInfo({ songId: songIds.lyricsFailed, ...info });

      expect(await adminSong(songIds.lyricsFailed)).toMatchObject({ title: info.title });
    });

    test("an unknown song is not found", async () => {
      const unknown = "00000000-0000-4000-8000-000000000000";

      await expect(api.admin.publishSong(unknown)).rejects.toMatchObject({ code: "not_found" });
    });
  });
});

// The files handler's port (D81), on the real RLS: only the user's token decides.
describe.runIf(testEnv)("supabase: song access for the files handler", () => {
  let accessAs: (who: "user" | "admin") => Promise<SongAccess>;

  // The tests only read, so one reset is enough.
  beforeAll(async () => {
    if (!testEnv) return;
    const p = await connect(testEnv);
    await p.reset();
    const accessFor = supabaseSongAccess(
      testEnv.VITE_SUPABASE_URL,
      testEnv.VITE_SUPABASE_PUBLISHABLE_KEY,
    );
    accessAs = async (who) => {
      const { data } = await p.clients[who].auth.getSession();
      return accessFor(data.session?.access_token ?? "");
    };
  });
  afterAll(async () => (await project)?.clear());

  const ids = [songIds.published, songIds.review, "00000000-0000-4000-8000-000000000000"];

  test("a user sees published songs only; an admin sees every song", async () => {
    const user = await (await accessAs("user")).visibleSongIds(ids);
    const admin = await (await accessAs("admin")).visibleSongIds(ids);

    expect(user).toEqual([songIds.published]);
    expect(admin.toSorted()).toEqual([songIds.published, songIds.review].toSorted());
  });

  test("isAdmin reads the user's own role", async () => {
    expect(await (await accessAs("user")).isAdmin()).toBe(false);
    expect(await (await accessAs("admin")).isAdmin()).toBe(true);
  });

  test("a bad token is unauthenticated", async () => {
    if (!testEnv) return;
    const access = supabaseSongAccess(
      testEnv.VITE_SUPABASE_URL,
      testEnv.VITE_SUPABASE_PUBLISHABLE_KEY,
    )("not-a-jwt");

    await expect(access.visibleSongIds(ids)).rejects.toMatchObject({ code: "unauthenticated" });
    await expect(access.isAdmin()).rejects.toMatchObject({ code: "unauthenticated" });
  });
});

// What the Api never does, so the fake can't be asked: direct table writes and other users' rows.
describe.runIf(testEnv)("supabase: direct access", () => {
  let p: TestProject;

  beforeAll(async () => {
    if (testEnv) p = await connect(testEnv);
  });
  beforeEach(() => p.reset());
  afterAll(() => p?.clear());

  test.each(["profiles", "songs", "song_requests", "jobs", "rooms", "room_members", "queue_items"])(
    "signed out: no access to %s (rule 1)",
    async (table) => {
      const { status } = await p.clients.signedOut.from(table).select("*");

      expect(status).toBe(401);
    },
  );

  test("signed out: no file, even of a published song (rule 2)", async () => {
    const path = p.files.find((f) => f.startsWith(songIds.published));
    const { error } = await p.clients.signedOut.storage
      .from("songs")
      .createSignedUrl(`${path}`, 60);

    expect(error).not.toBeNull();
  });

  test("a user reads only their own profile, and can't make themselves admin (rule 3)", async () => {
    const { data } = await p.clients.user.from("profiles").select("id");
    const update = await p.clients.user
      .from("profiles")
      .update({ role: "admin" })
      .eq("id", p.userIds.user);

    expect(data).toEqual([{ id: p.userIds.user }]);
    expect(update.status).toBe(403);
  });

  test("a user sees only their own requests, and can't request as someone else (rule 5)", async () => {
    const { data } = await p.clients.user.from("song_requests").select("requested_by");
    const insert = await p.clients.user
      .from("song_requests")
      .insert({ youtube_video_id: testVideoId("dQw4w9WgXcQ"), requested_by: p.userIds.other });

    expect(data).toEqual([{ requested_by: p.userIds.user }]);
    expect(insert.status).toBe(403);
  });

  test("rooms: no direct room or member rows; songs are added only as yourself, at the end (rule 21)", async () => {
    const room = await p.admin.createRoom();
    await p.user.joinRoom(room.id);
    const members = await p.clients.user.from("room_members").select("*");
    const newRoom = await p.clients.user.from("rooms").insert({ host_id: p.userIds.user });
    const asHost = await p.clients.user
      .from("queue_items")
      .insert({ room_id: room.id, song_id: songIds.published, added_by: p.userIds.admin });
    // A guest's song first in the queue would cut off the one playing.
    const first = await p.clients.user
      .from("queue_items")
      .insert({ room_id: room.id, song_id: songIds.published, created_at: "2000-01-01T00:00:00Z" });

    expect([members.status, newRoom.status, asHost.status, first.status]).toEqual([
      403, 403, 403, 403,
    ]);
  });

  test("a user can't update or delete songs directly (rule 8)", async () => {
    const update = await p.clients.user
      .from("songs")
      .update({ title: "hacked" })
      .eq("id", songIds.published);
    const remove = await p.clients.user.from("songs").delete().eq("id", songIds.published);

    expect([update.status, remove.status]).toEqual([403, 403]);
  });

  test("a user can't get a file of an unpublished song (rule 9)", async () => {
    const path = p.files.find((f) => f.startsWith(songIds.review));
    const { error } = await p.clients.user.storage.from("songs").createSignedUrl(`${path}`, 60);

    expect(error).not.toBeNull();
  });

  test("a published song has every file and the lyrics (rule 15)", async () => {
    const { error } = await p.clients.service.from("songs").insert({
      youtube_video_id: testVideoId("xxIncomplet"),
      title: "[test] Incomplete",
      artist: "Test",
      language: "en",
      published_at: new Date().toISOString(),
    });

    expect(error).toMatchObject({ code: "23514" });
  });

  test.each([
    ["overwrite the audio", songIds.review, "instrumental.mp3", "audio/mpeg"],
    ["overwrite the AAC audio (D63)", songIds.review, "instrumental.m4a", "audio/mp4"],
    ["add another kind of file", songIds.review, "notes.json", "application/json"],
    ["write outside a song's folder", "not-a-song", "karaoke-1.json", "application/json"],
  ])("an admin can't %s (rule 19)", async (_, folder, name, type) => {
    const { error } = await p.clients.admin.storage
      .from("songs")
      .upload(`${folder}/${name}`, new Blob(["{}"], { type }), { upsert: true });

    expect(error).not.toBeNull();
  });

  test("a user can't add a synced lyrics file (rule 19)", async () => {
    const { error } = await p.clients.user.storage
      .from("songs")
      .upload(`${songIds.review}/karaoke-1.json`, new Blob(["{}"], { type: "application/json" }));

    expect(error).not.toBeNull();
  });

  test("a song can't point to a file that isn't there (rule 19)", async () => {
    const { status } = await p.clients.admin.rpc("save_synced_lyrics", {
      song_id: songIds.review,
      synced_lyrics_path: `${songIds.review}/karaoke-missing.json`,
    });

    expect(status).toBe(422);
  });
});

// D48: the worker's functions, called with the secret key. The app never calls them, so the fake
// has none. Tests claim only their own song's job (only_song_id), never a real one.
describe.runIf(testEnv)("supabase: worker functions", () => {
  let p: TestProject;

  beforeAll(async () => {
    if (testEnv) p = await connect(testEnv);
  });
  beforeEach(() => p.reset());
  afterAll(() => p?.clear());

  const claimSchema = z.object({ job_id: z.uuid(), step: z.string() });
  const call = (fn: string, args?: object) => p.clients.service.rpc(fn, args);

  const approve = () =>
    p.admin.approveRequest({ youtubeVideoId: testVideoId("HrkPWpB4JFg"), ...info });
  const claim = async (songId: string) => {
    const { data, error } = await call("claim_job", { only_song_id: songId });
    if (error) throw error;
    return data === null ? null : claimSchema.parse(data);
  };
  const jobs = async (songId: string) =>
    (
      await p.clients.service
        .from("jobs")
        .select("step, status, error")
        .eq("song_id", songId)
        .order("created_at")
    ).data;
  const audioOutputs = (songId: string) => ({
    duration_seconds: 222,
    original_audio_path: `${songId}/original.mp3`,
    instrumental_path: `${songId}/instrumental.mp3`,
    vocals_path: `${songId}/vocals.mp3`,
  });

  test.each(["signedOut", "user", "admin"] as const)(
    "%s can't call them (rule 17)",
    async (who) => {
      const client = p.clients[who];
      const results = await Promise.all([
        client.rpc("claim_job", { only_song_id: songIds.lyricsFailed }),
        client.rpc("complete_job", { job_id: crypto.randomUUID() }),
        client.rpc("fail_job", { job_id: crypto.randomUUID(), error: "x" }),
        client.rpc("fail_stale_jobs"),
      ]);

      expect(results.map((r) => r.error?.code)).toEqual(Array(4).fill("42501"));
    },
  );

  test("a song goes through audio, lyrics and alignment, then waits for review (rule 18)", async () => {
    const song = await approve();

    const audio = await claim(song.id);
    const nothingElse = await claim(song.id);
    await call("complete_job", { job_id: audio?.job_id, ...audioOutputs(song.id) });
    const lyrics = await claim(song.id);
    await call("complete_job", { job_id: lyrics?.job_id, lyrics: "  La la\nla  " });
    const alignment = await claim(song.id);
    await call("complete_job", {
      job_id: alignment?.job_id,
      synced_lyrics_path: `${song.id}/karaoke.json`,
    });

    expect([audio?.step, nothingElse, lyrics?.step, alignment?.step]).toEqual([
      "audio",
      null,
      "lyrics",
      "alignment",
    ]);
    expect(await jobs(song.id)).toEqual(
      ["audio", "lyrics", "alignment"].map((step) => ({ step, status: "succeeded", error: null })),
    );
    const { data } = await p.clients.service.from("songs").select("lyrics").eq("id", song.id);
    expect(data).toEqual([{ lyrics: "La la\nla" }]);
    expect((await p.admin.listAdminSongs()).find((s) => s.id === song.id)?.stage).toBe("review");
  });

  test("a job running for over 2 hours is failed, a newer one is not (rule 18)", async () => {
    const song = await approve();
    const job = await claim(song.id);
    const startedHoursAgo = async (hours: number) => {
      const started = new Date(Date.now() - hours * 3_600_000).toISOString();
      const { error } = await p.clients.service
        .from("jobs")
        .update({ started_at: started })
        .eq("id", job?.job_id ?? "");
      if (error) throw error;
    };

    await startedHoursAgo(1.5);
    const recent = await call("fail_stale_jobs", { only_song_id: song.id });
    await startedHoursAgo(2.5);
    const stale = await call("fail_stale_jobs", { only_song_id: song.id });

    expect([recent.data, stale.data]).toEqual([0, 1]);
    expect(await jobs(song.id)).toEqual([
      { step: "audio", status: "failed", error: "Timed out: the worker stopped during this job" },
    ]);
  });

  test("complete_job needs the step's outputs and a running job (rule 18)", async () => {
    const song = await approve();
    const job = await claim(song.id);

    const missing = await call("complete_job", { job_id: job?.job_id, duration_seconds: 60 });
    const failed = await call("fail_job", { job_id: job?.job_id, error: "demucs crashed" });
    const late = await call("complete_job", { job_id: job?.job_id, ...audioOutputs(song.id) });

    expect([missing.error?.code, failed.error, late.error?.code]).toEqual(["PT422", null, "PT409"]);
    expect(await jobs(song.id)).toEqual([
      { step: "audio", status: "failed", error: "demucs crashed" },
    ]);
  });
});
