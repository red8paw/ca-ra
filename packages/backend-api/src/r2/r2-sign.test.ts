import { expect, test } from "vitest";
import { createR2Signer } from "./r2-sign";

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
