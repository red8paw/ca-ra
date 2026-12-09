import { describe, expect, test, vi } from "vitest";
import { signedUrlSeconds, signWithReuse, type Sign, type UrlStorage } from "./signed-urls";

const hour = 60 * 60 * 1000;

const memoryStorage = (): UrlStorage => {
  const items = new Map<string, string>();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
  };
};

// Each call returns new URLs, like Supabase (a new token every time).
const fakeSign = () => {
  let calls = 0;
  return vi.fn<Sign>(async (paths) => {
    calls += 1;
    return Object.fromEntries(
      paths.map((path) => [path, `https://cdn.test/${path}?token=${calls}`]),
    );
  });
};

describe("signWithReuse", () => {
  test("a second call reuses the saved URLs, so the browser can use its cache", async () => {
    const storage = memoryStorage();
    const sign = fakeSign();

    const first = await signWithReuse(["a.m4a", "b.m4a"], sign, storage, 0);
    const second = await signWithReuse(["a.m4a", "b.m4a"], sign, storage, hour);

    expect(second("a.m4a")).toBe(first("a.m4a"));
    expect(sign).toHaveBeenCalledOnce();
    expect(sign).toHaveBeenCalledWith(["a.m4a", "b.m4a"]);
  });

  test("signs only the paths it has no URL for, and reuses the others", async () => {
    const storage = memoryStorage();
    const sign = fakeSign();

    const first = await signWithReuse(["a.m4a", "b.json"], sign, storage, 0);
    const second = await signWithReuse(["a.m4a", "c.json"], sign, storage, 0);

    expect(sign).toHaveBeenLastCalledWith(["c.json"]);
    expect(second("a.m4a")).toBe(first("a.m4a"));
  });

  test("two calls at once keep each other's URLs", async () => {
    const storage = memoryStorage();
    const sign = fakeSign();

    await Promise.all([
      signWithReuse(["cover.jpg"], sign, storage, 0),
      signWithReuse(["a.m4a"], sign, storage, 0),
    ]);
    await signWithReuse(["cover.jpg", "a.m4a"], sign, storage, 0);

    expect(sign).toHaveBeenCalledTimes(2);
  });

  test.each([
    ["one hour or less left", signedUrlSeconds * 1000 - hour],
    ["expired", signedUrlSeconds * 1000 + 1],
  ])("signs again when the saved URL has %s", async (_, later) => {
    const storage = memoryStorage();
    const sign = fakeSign();

    const first = await signWithReuse(["a.m4a"], sign, storage, 0);
    const second = await signWithReuse(["a.m4a"], sign, storage, later);

    expect(second("a.m4a")).not.toBe(first("a.m4a"));
  });

  test.each([
    ["no storage", undefined],
    ["broken JSON", { getItem: () => "{", setItem: () => {} }],
    ["the wrong shape", { getItem: () => '{"a.m4a":"x"}', setItem: () => {} }],
    [
      "storage that throws",
      {
        getItem: () => {
          throw new Error("blocked");
        },
        setItem: () => {
          throw new Error("blocked");
        },
      },
    ],
  ])("with %s, it signs every time", async (_, storage) => {
    const sign = fakeSign();

    const urls = await signWithReuse(["a.m4a"], sign, storage, 0);
    await signWithReuse(["a.m4a"], sign, storage, 0);

    expect(urls("a.m4a")).toBe("https://cdn.test/a.m4a?token=1");
    expect(sign).toHaveBeenCalledTimes(2);
  });

  test("a path Supabase did not sign is an error", async () => {
    const urls = await signWithReuse(["a.m4a"], async () => ({}), memoryStorage(), 0);

    expect(() => urls("a.m4a")).toThrow("No signed URL for a.m4a");
  });
});
