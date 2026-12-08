import { describe, expect, test } from "vitest";
import { testFiles } from "../supabase/test-files";
import { createS3Signer, s3ConfigSchema } from "./s3-sign";

const sign = createS3Signer(
  s3ConfigSchema.parse({
    S3_ENDPOINT: "https://s3.example.com/",
    S3_REGION: "garage",
    S3_BUCKET: "songs",
    S3_ACCESS_KEY_ID: "key123",
    S3_SECRET_ACCESS_KEY: "secret",
  }),
);

// Only the shape here: whether the server accepts the signature needs the real bucket.
test("a link points at the file, path style, and carries a query signature", async () => {
  const url = new URL(await sign("VNA0M1811249/karaoke.json", 300));

  expect(url.origin).toBe("https://s3.example.com");
  expect(url.pathname).toBe("/songs/VNA0M1811249/karaoke.json");
  expect(url.searchParams.get("X-Amz-Expires")).toBe("300");
  expect(url.searchParams.get("X-Amz-Credential")).toMatch(
    /^key123\/\d{8}\/garage\/s3\/aws4_request$/,
  );
  expect(url.searchParams.get("X-Amz-Signature")).toMatch(/^[0-9a-f]{64}$/);
  expect(url.searchParams.get("X-Amz-Signature")).not.toContain("secret");
});

test("refuses a plain http endpoint: the keys' signatures would travel in clear", () => {
  expect(
    s3ConfigSchema.safeParse({
      S3_ENDPOINT: "http://s3.example.com",
      S3_REGION: "garage",
      S3_BUCKET: "songs",
      S3_ACCESS_KEY_ID: "key123",
      S3_SECRET_ACCESS_KEY: "secret",
    }).success,
  ).toBe(false);
});

const config = s3ConfigSchema.safeParse(import.meta.env).data;

// The real bucket (keys in .env or CI; skipped without them). It reads a test file uploaded once
// (supabase/test-files.ts): the NAS can't delete, so the tests never write.
describe.runIf(config)("the real bucket", () => {
  const real = () => {
    if (!config) throw new Error("No S3 keys");
    return createS3Signer(config);
  };
  const [path, content] = Object.entries(testFiles)[0] ?? [];

  test("a signed GET reads the file, with CORS for the site and byte ranges for seeking", async () => {
    if (!path) throw new Error("No test file");
    const url = await real()(path, 60);
    const get = await fetch(url, { headers: { Origin: "https://cara-99y.pages.dev" } });
    const range = await fetch(url, { headers: { Range: "bytes=0-1" } });

    expect(get.status).toBe(200);
    expect(await get.text()).toBe(content);
    expect(get.headers.get("Access-Control-Allow-Origin")).toBe("https://cara-99y.pages.dev");
    expect(range.status).toBe(206);
  });

  test("a changed link or a link without a signature is refused", async () => {
    if (!path) throw new Error("No test file");
    const url = new URL(await real()(path, 60));
    const changed = new URL(url);
    changed.searchParams.set("X-Amz-Expires", "604800");

    expect((await fetch(changed)).status).toBe(403);
    expect((await fetch(`${url.origin}${url.pathname}`)).ok).toBe(false);
  });
});
