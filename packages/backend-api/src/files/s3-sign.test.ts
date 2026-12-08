import { AwsClient } from "aws4fetch";
import { afterAll, describe, expect, test } from "vitest";
import { createR2Signer, r2ConfigSchema } from "./r2-sign";

const sign = createR2Signer({
  accountId: "account123",
  bucket: "songs",
  accessKeyId: "key123",
  secretAccessKey: "secret",
});

// Only the shape here: whether R2 accepts the signature needs a real bucket.
test.each(["GET", "PUT"] as const)(
  "a %s link points at the file and carries a query signature",
  async (method) => {
    const url = new URL(await sign(method, "song-1/karaoke-1.json", 300));

    expect(url.origin).toBe("https://account123.r2.cloudflarestorage.com");
    expect(url.pathname).toBe("/songs/song-1/karaoke-1.json");
    expect(url.searchParams.get("X-Amz-Expires")).toBe("300");
    expect(url.searchParams.get("X-Amz-Credential")).toMatch(
      /^key123\/\d{8}\/auto\/s3\/aws4_request$/,
    );
    expect(url.searchParams.get("X-Amz-Signature")).toMatch(/^[0-9a-f]{64}$/);
    expect(url.searchParams.get("X-Amz-Signature")).not.toContain("secret");
  },
);

test("a GET and a PUT link for the same file differ, so a read link can't be used to write", async () => {
  const read = new URL(await sign("GET", "song-1/a.m4a", 300));
  const write = new URL(await sign("PUT", "song-1/a.m4a", 300));

  expect(read.searchParams.get("X-Amz-Signature")).not.toBe(
    write.searchParams.get("X-Amz-Signature"),
  );
});

const config = r2ConfigSchema.safeParse(import.meta.env).data;

// The real bucket (keys in .env or CI; skipped without them): R2 accepts our signatures.
describe.runIf(config)("R2, the real bucket", () => {
  const key = `test/${crypto.randomUUID()}.json`;
  const real = () => {
    if (!config) throw new Error("No R2 keys");
    const aws = new AwsClient({ ...config, service: "s3", region: "auto" });
    return { sign: createR2Signer(config), aws };
  };

  // A test file must not stay in the bucket.
  afterAll(async () => {
    const { sign, aws } = real();
    const url = new URL(await sign("GET", key, 60));
    const deleted = await aws.fetch(`${url.origin}${url.pathname}`, { method: "DELETE" });
    expect(deleted.status).toBe(204);
  });

  test("a signed PUT uploads, a signed GET reads it back with CORS for the site", async () => {
    const { sign } = real();
    const body = JSON.stringify({ hello: "r2" });

    const put = await fetch(await sign("PUT", key, 60), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body,
    });
    const get = await fetch(await sign("GET", key, 60), {
      headers: { Origin: "https://cara-99y.pages.dev" },
    });

    expect(put.status).toBe(200);
    expect(get.status).toBe(200);
    expect(await get.text()).toBe(body);
    expect(get.headers.get("Access-Control-Allow-Origin")).toBe("https://cara-99y.pages.dev");
  });

  test("a changed link or a link without a signature is refused", async () => {
    const { sign } = real();
    const url = new URL(await sign("GET", key, 60));
    const changed = new URL(url);
    changed.searchParams.set("X-Amz-Expires", "604800");

    expect((await fetch(changed)).status).toBe(403);
    expect((await fetch(`${url.origin}${url.pathname}`)).status).toBe(400);
  });
});
