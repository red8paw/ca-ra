import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";

/** A video as YouTube's oEmbed describes it. The uploader wrote both: show them as text only. */
export type YoutubeVideo = { title: string; channel: string };

// D21: another site's answer. Only the fields we use.
const oembedSchema = z.object({ title: z.string(), author_name: z.string() });

/**
 * D35: the video's title and channel, from the browser (oEmbed allows CORS; no API key). Null when YouTube has no
 * video to show: deleted, private, or not embeddable. Throws on other failures (network, too many requests).
 */
export const fetchYoutubeVideo = async (videoId: string): Promise<YoutubeVideo | null> => {
  const params = new URLSearchParams({
    url: `https://www.youtube.com/watch?v=${videoId}`,
    format: "json",
  });
  const response = await fetch(`https://www.youtube.com/oembed?${params}`);
  if (response.status >= 400 && response.status < 500 && response.status !== 429) return null;
  if (!response.ok) throw new Error(`YouTube oEmbed: ${response.status}`);
  const { title, author_name } = oembedSchema.parse(await response.json());
  return { title, channel: author_name };
};

export const youtubeVideoQuery = (videoId: string) =>
  queryOptions({
    queryKey: ["youtube-video", videoId],
    queryFn: () => fetchYoutubeVideo(videoId),
    // A video's title rarely changes: one call per video per visit. No retries: YouTube may be limiting us.
    staleTime: Infinity,
    retry: false,
  });
