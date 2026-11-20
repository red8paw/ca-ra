import { expect, test, vi } from "vitest";
import { fetchYoutubeVideo } from "./youtube-video";

const answer = (body: unknown, status = 200) =>
  vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json(body, { status }));

test("asks oEmbed for the video and returns its title and channel", async () => {
  const fetch = answer({ title: "Ed Sheeran - Perfect", author_name: "Ed Sheeran", type: "video" });

  expect(await fetchYoutubeVideo("2Vv-BfVoq4g")).toEqual({
    title: "Ed Sheeran - Perfect",
    channel: "Ed Sheeran",
  });
  expect(fetch).toHaveBeenCalledWith(
    "https://www.youtube.com/oembed?url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3D2Vv-BfVoq4g&format=json",
  );
});

test.each([400, 401, 403, 404])("a %i means YouTube has no video to show: null", async (status) => {
  answer("Not Found", status);
  expect(await fetchYoutubeVideo("2Vv-BfVoq4g")).toBeNull();
});

test.each([429, 500])("a %i is a failure, not a missing video", async (status) => {
  answer("Error", status);
  await expect(fetchYoutubeVideo("2Vv-BfVoq4g")).rejects.toThrow(`YouTube oEmbed: ${status}`);
});

test("an answer without a title is refused", async () => {
  answer({ author_name: "Ed Sheeran" });
  await expect(fetchYoutubeVideo("2Vv-BfVoq4g")).rejects.toThrow();
});
