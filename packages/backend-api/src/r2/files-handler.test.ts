import { describe, expect, test, vi } from "vitest";
import { ApiError } from "../api";
import { handleSign, handleUpload, type FilesDeps, type SongAccess } from "./files-handler";
import type { SignR2 } from "./r2-sign";

const published = "11111111-1111-4111-8111-111111111111";
const inReview = "22222222-2222-4222-8222-222222222222";
const missing = "33333333-3333-4333-8333-333333333333";

// Mirrors the songs RLS: users see published songs, admins see every song.
const fakeAccess = (token: string): SongAccess => {
  if (token === "expired") {
    return {
      visibleSongIds: () => Promise.reject(new ApiError("unauthenticated")),
      isAdmin: () => Promise.reject(new ApiError("unauthenticated")),
    };
  }
  const admin = token === "admin";
  const visible = admin ? [published, inReview] : [published];
  return {
    visibleSongIds: async (songIds) => songIds.filter((id) => visible.includes(id)),
    isAdmin: async () => admin,
  };
};

const fakeSign = vi.fn<SignR2>(
  async (method, key, seconds) => `https://r2.test/${key}?${method}&${seconds}`,
);

const deps: FilesDeps = { accessFor: fakeAccess, sign: fakeSign, now: () => 1_700_000_000_000 };

const post = (token: string | null, body: unknown) =>
  new Request("https://ca-ra.test/api/files", {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

describe("handleSign", () => {
  const sign = (token: string | null, paths: unknown, seconds: unknown = 3600) =>
    handleSign(post(token, { paths, seconds }), deps);

  test("signs a read link for each file of a song the user can see", async () => {
    const response = await sign("user", [
      `${published}/instrumental.m4a`,
      `${published}/karaoke.json`,
    ]);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      urls: {
        [`${published}/instrumental.m4a`]: `https://r2.test/${published}/instrumental.m4a?GET&3600`,
        [`${published}/karaoke.json`]: `https://r2.test/${published}/karaoke.json?GET&3600`,
      },
    });
  });

  test("an admin also gets the files of a song in review", async () => {
    expect((await sign("admin", [`${inReview}/original.m4a`])).status).toBe(200);
  });

  test.each([
    ["no token", null, [`${published}/a.m4a`], 401, "unauthenticated"],
    ["an expired token", "expired", [`${published}/a.m4a`], 401, "unauthenticated"],
    ["a user, a song in review", "user", [`${inReview}/a.m4a`], 404, "not_found"],
    [
      "a user, one hidden song among others",
      "user",
      [`${published}/a.m4a`, `${inReview}/a.m4a`],
      404,
      "not_found",
    ],
    ["an admin, no such song", "admin", [`${missing}/a.m4a`], 404, "not_found"],
    ["no paths", "user", [], 400, "invalid_input"],
    ["a path outside a song folder", "user", ["a.m4a"], 400, "invalid_input"],
    ["a path one level too deep", "user", [`${published}/x/a.m4a`], 400, "invalid_input"],
    ["a path that climbs up", "user", [`${published}/../a.m4a`], 400, "invalid_input"],
    ["a dot file", "user", [`${published}/..`], 400, "invalid_input"],
  ])("refuses %s", async (_, token, paths, status, code) => {
    const response = await sign(token, paths);

    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ code });
  });

  test.each([
    ["longer than a day", 24 * 60 * 60 + 1],
    ["zero", 0],
    ["not a whole second", 1.5],
  ])("refuses a link time %s", async (_, seconds) => {
    expect((await sign("user", [`${published}/a.m4a`], seconds)).status).toBe(400);
  });

  test("refuses a body that isn't JSON", async () => {
    expect((await handleSign(post("user", "not json"), deps)).status).toBe(400);
  });

  test("lets an unexpected error through, so the platform logs it and answers 500", async () => {
    const broken: FilesDeps = { ...deps, sign: () => Promise.reject(new Error("R2 down")) };

    await expect(
      handleSign(post("user", { paths: [`${published}/a.m4a`], seconds: 60 }), broken),
    ).rejects.toThrow("R2 down");
  });
});

describe("handleUpload", () => {
  const upload = (token: string | null, songId: unknown) =>
    handleUpload(post(token, { songId }), deps);

  test("gives an admin a short upload link for a new timings file the server names", async () => {
    const response = await upload("admin", inReview);

    expect(response.status).toBe(200);
    const path = `${inReview}/karaoke-1700000000000.json`;
    expect(await response.json()).toEqual({ path, url: `https://r2.test/${path}?PUT&300` });
  });

  test.each([
    ["no token", null, published, 401, "unauthenticated"],
    ["a user", "user", published, 403, "forbidden"],
    ["no such song", "admin", missing, 404, "not_found"],
    ["a song id that isn't a uuid", "admin", "../etc", 400, "invalid_input"],
  ])("refuses %s", async (_, token, songId, status, code) => {
    const response = await upload(token, songId);

    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ code });
  });
});
