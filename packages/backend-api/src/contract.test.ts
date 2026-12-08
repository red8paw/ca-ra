import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import type { Api } from "./api";
import type { SongAccess } from "./files/files-handler";
import { createFakeApi, createFakeDb } from "./fake/fake-api";
import { songIds } from "./fake/seed";
import {
  connectTestProject,
  testEnv,
  type ContractEnv,
  type TestProject,
} from "./supabase/test-project";
import { supabaseSongAccess } from "./supabase/song-access";
import { songFiles } from "./supabase/test-files";

// D45: the same tests on the fake and on the real Supabase project, so the RLS rules are proven
// through the real API and the fake can't drift from them. Rule numbers: D46.

type Session = { user: Api; admin: Api; signedOut: Api };

type Backend = {
  name: string;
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
const connect = (env: ContractEnv) => (project ??= connectTestProject(env));

const supabaseBackend = (env: ContractEnv): Backend => ({
  name: "supabase",
  connect: () => connect(env),
  reset: async () => (await connect(env)).reset(),
  clear: async () => (await connect(env)).clear(),
});

// INTERVIEW: one suite, two backends. Real Supabase proves RLS; the fake run proves the fake matches it. No secrets (fork PR) → fake only.
const backends = [fakeBackend(), ...(testEnv ? [supabaseBackend(testEnv)] : [])];

describe.each(backends)("$name", (backend) => {
  let api: Session;

  beforeAll(async () => {
    api = await backend.connect();
  });
  beforeEach(() => backend.reset());
  afterAll(() => backend.clear());

  describe("signed out (rules 1, 2)", () => {
    test("no profile", async () => {
      expect(await api.signedOut.getCurrentProfile()).toBeNull();
    });

    test.each<[string, (api: Api) => Promise<unknown>]>([
      ["songs", (a) => a.listSongs()],
      ["a published song", (a) => a.getSong(songIds.published)],
      ["its files", (a) => a.getPlaybackSources(songIds.published)],
      ["a new room", (a) => a.createRoom()],
      ["a queue", (a) => a.listQueue("00000000-0000-4000-8000-000000000000")],
    ])("can't read or call %s", async (_, call) => {
      await expect(call(api.signedOut)).rejects.toMatchObject({ code: "unauthenticated" });
    });
  });

  describe("user", () => {
    test("a new user gets the role user (rule 9)", async () => {
      expect(await api.user.getCurrentProfile()).toMatchObject({ role: "user" });
    });

    test("favourites: only the user's own, only songs they can see, twice is fine (rule 10)", async () => {
      await api.user.setFavorite({ songId: songIds.published, favorite: true });
      await api.user.setFavorite({ songId: songIds.published, favorite: true });
      expect(await api.user.listFavoriteSongIds()).toEqual([songIds.published]);
      expect(await api.admin.listFavoriteSongIds()).toEqual([]);
      // Another user's unstar deletes only their own row.
      await api.admin.setFavorite({ songId: songIds.published, favorite: false });
      expect(await api.user.listFavoriteSongIds()).toEqual([songIds.published]);

      await expect(
        api.user.setFavorite({ songId: songIds.unpublished, favorite: true }),
      ).rejects.toMatchObject({ code: "forbidden" });

      await api.user.setFavorite({ songId: songIds.published, favorite: false });
      await api.user.setFavorite({ songId: songIds.published, favorite: false });
      expect(await api.user.listFavoriteSongIds()).toEqual([]);
    });

    // INTERVIEW: toContain only: order is NOT part of the contract (real sorts by published_at, the fake keeps seed order).
    test("lists only published songs (rule 4)", async () => {
      const ids = (await api.user.listSongs()).map((s) => s.id);

      expect(ids).toContain(songIds.published);
      expect(ids).not.toContain(songIds.unpublished);
    });

    test("an unpublished song is not found, for the song and its files (rules 4, 6)", async () => {
      await expect(api.user.getSong(songIds.unpublished)).rejects.toMatchObject({
        code: "not_found",
      });
      await expect(api.user.getPlaybackSources(songIds.unpublished)).rejects.toMatchObject({
        code: "not_found",
      });
    });

    test("playback sources: original, instrumental and synced lyrics", async () => {
      const sources = await api.user.getPlaybackSources(songIds.published);

      expect(sources.originalUrl).toMatch(/\/original\.(m4a|mp3)(\?|$)/);
      expect(sources.instrumentalUrl).toMatch(/\/instrumental\.(m4a|mp3)(\?|$)/);
      expect(sources.syncedLyricsUrl).toMatch(/\/karaoke\.json(\?|$)/);
    });

    test("a song comes with its cover", async () => {
      const song = await api.user.getSong(songIds.published);

      expect(song.coverUrl).toMatch(/^(data:image\/svg\+xml,|https:\/\/.+\/cover\.jpg\?)/);
    });
  });

  // The admin hosts, so the host can see songs that aren't published; the user is the guest.
  describe("rooms (rule 11)", () => {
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
      expect(await queue(api.user, room.id)).toEqual([songIds.published]);
      expect(await queue(api.admin, room.id)).toEqual([songIds.published]);
    });

    test("an unknown room is not found", async () => {
      await expect(api.user.joinRoom("00000000-0000-4000-8000-000000000000")).rejects.toMatchObject(
        { code: "not_found" },
      );
    });

    test.each(["admin", "user"] as const)(
      "%s can't add a song that isn't published",
      async (who) => {
        const room = await api.admin.createRoom();
        await api.user.joinRoom(room.id);

        await expect(
          api[who].addToQueue({ roomId: room.id, songId: songIds.unpublished }),
        ).rejects.toMatchObject({
          code: "forbidden",
        });
      },
    );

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

    test("an admin previews the files of a song that isn't published (rule 7)", async () => {
      const sources = await api.admin.getPlaybackSources(songIds.unpublished);

      expect(sources.syncedLyricsUrl).toMatch(/\/karaoke\.json(\?|$)/);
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

  const ids = [songIds.published, songIds.unpublished, "XXTST2699999"];

  test("a user sees published songs only; an admin sees every song", async () => {
    const user = await (await accessAs("user")).visibleSongIds(ids);
    const admin = await (await accessAs("admin")).visibleSongIds(ids);

    expect(user).toEqual([songIds.published]);
    expect(admin.toSorted()).toEqual([songIds.published, songIds.unpublished].toSorted());
  });

  test("a bad token is unauthenticated", async () => {
    if (!testEnv) return;
    const access = supabaseSongAccess(
      testEnv.VITE_SUPABASE_URL,
      testEnv.VITE_SUPABASE_PUBLISHABLE_KEY,
    )("not-a-jwt");

    await expect(access.visibleSongIds(ids)).rejects.toMatchObject({ code: "unauthenticated" });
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

  test.each(["profiles", "songs", "favorites", "rooms", "room_members", "queue_items"])(
    "signed out: no access to %s (rule 1)",
    async (table) => {
      const { status } = await p.clients.signedOut.from(table).select("*");

      expect(status).toBe(401);
    },
  );

  test("a user reads only their own profile, and can't make themselves admin (rule 3)", async () => {
    const { data } = await p.clients.user.from("profiles").select("id");
    const update = await p.clients.user
      .from("profiles")
      .update({ role: "admin" })
      .eq("id", p.userIds.user);

    expect(data).toEqual([{ id: p.userIds.user }]);
    expect(update.status).toBe(403);
  });

  test("rooms: no direct room or member rows; songs are added only as yourself, at the end (rule 11)", async () => {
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

  test("a user can't update or delete songs directly (rule 5)", async () => {
    const update = await p.clients.user
      .from("songs")
      .update({ title: "hacked" })
      .eq("id", songIds.published);
    const remove = await p.clients.user.from("songs").delete().eq("id", songIds.published);

    expect([update.status, remove.status]).toEqual([403, 403]);
  });

  test("a song needs a valid ISRC and every file (rule 8)", async () => {
    const row = {
      id: "XXTST2699998",
      title: "[test] Incomplete",
      artist: "Test",
      language: "en",
      duration_seconds: 1,
      lyrics: "x",
    };
    const missingFiles = await p.clients.service.from("songs").insert(row);
    const badId = await p.clients.service
      .from("songs")
      .insert({ ...row, ...songFiles("XXTST2699998"), id: "xxtst2699998" });

    expect(missingFiles.error).toMatchObject({ code: "23502" });
    expect(badId.error).toMatchObject({ code: "23514" });
  });
});
