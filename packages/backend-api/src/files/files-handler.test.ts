import { describe, expect, test, vi } from "vitest";
import { ApiError } from "../api";
import { handleSign, maxPathsPerSign, type FilesDeps, type SongAccess } from "./files-handler";
import type { SignS3 } from "./s3-sign";

const published = "VNA0M1811249";
const hidden = "QMFME2228983";
const missing = "XXTST0000000";

// Mirrors the songs RLS: users see published songs, admins see every song.
const fakeAccess = (token: string): SongAccess => {
  if (token === "expired") {
    return { visibleSongIds: () => Promise.reject(new ApiError("unauthenticated")) };
  }
  const visible = token === "admin" ? [published, hidden] : [published];
  return { visibleSongIds: async (songIds) => songIds.filter((id) => visible.includes(id)) };
};

const fakeSign = vi.fn<SignS3>(async (key, seconds) => `https://s3.test/${key}?${seconds}`);

const deps: FilesDeps = { accessFor: fakeAccess, sign: fakeSign };

const post = (token: string | null, body: unknown) =>
  new Request("https://ca-ra.test/api/files/sign", {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

describe("handleSign", () => {
  const sign = (token: string | null, paths: unknown) => handleSign(post(token, { paths }), deps);

  test("signs a read link for each file of a song the user can see", async () => {
    const response = await sign("user", [
      `${published}/instrumental.m4a`,
      `${published}/cover.jpg`,
    ]);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      urls: {
        [`${published}/instrumental.m4a`]: `https://s3.test/${published}/instrumental.m4a?86400`,
        [`${published}/cover.jpg`]: `https://s3.test/${published}/cover.jpg?86400`,
      },
    });
  });

  test("an admin also gets the files of a song that isn't published", async () => {
    expect((await sign("admin", [`${hidden}/original.m4a`])).status).toBe(200);
  });

  test("a page of covers in one call", async () => {
    const paths = Array.from({ length: maxPathsPerSign }, () => `${published}/cover.jpg`);

    expect((await sign("user", paths)).status).toBe(200);
  });

  test.each([
    ["no token", null, [`${published}/a.m4a`], 401, "unauthenticated"],
    ["an expired token", "expired", [`${published}/a.m4a`], 401, "unauthenticated"],
    ["a user, a song that isn't published", "user", [`${hidden}/a.m4a`], 404, "not_found"],
    [
      "a user, one hidden song among others",
      "user",
      [`${published}/a.m4a`, `${hidden}/a.m4a`],
      404,
      "not_found",
    ],
    ["an admin, no such song", "admin", [`${missing}/a.m4a`], 404, "not_found"],
    ["no paths", "user", [], 400, "invalid_input"],
    [
      "more paths than one call takes",
      "user",
      Array.from({ length: maxPathsPerSign + 1 }, () => `${published}/a.m4a`),
      400,
      "invalid_input",
    ],
    ["a path outside a song folder", "user", ["a.m4a"], 400, "invalid_input"],
    ["a folder that isn't an ISRC", "user", ["song-1/a.m4a"], 400, "invalid_input"],
    ["a lower-case ISRC", "user", [`${published.toLowerCase()}/a.m4a`], 400, "invalid_input"],
    ["a path one level too deep", "user", [`${published}/x/a.m4a`], 400, "invalid_input"],
    ["a path that climbs up", "user", [`${published}/../a.m4a`], 400, "invalid_input"],
    ["a dot file", "user", [`${published}/..`], 400, "invalid_input"],
  ])("refuses %s", async (_, token, paths, status, code) => {
    const response = await sign(token, paths);

    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ code });
  });

  test("refuses a body that isn't JSON", async () => {
    expect((await handleSign(post("user", "not json"), deps)).status).toBe(400);
  });

  test("lets an unexpected error through, so the platform logs it and answers 500", async () => {
    const broken: FilesDeps = { ...deps, sign: () => Promise.reject(new Error("NAS down")) };

    await expect(
      handleSign(post("user", { paths: [`${published}/a.m4a`] }), broken),
    ).rejects.toThrow("NAS down");
  });
});
