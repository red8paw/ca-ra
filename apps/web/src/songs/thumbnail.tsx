import type { Thumbnail as ThumbnailImage } from "@ca-ra/supabase-api";
import { useState } from "react";

type ThumbnailProps = {
  thumbnail: ThumbnailImage;
  /** How wide the image shows, for the browser to pick a file from `srcSet`, e.g. "96px". */
  sizes: string;
  /** The page's main image (its Largest Contentful Paint): load it first, not lazily. */
  priority?: boolean;
  className?: string;
};

/**
 * A song's YouTube thumbnail (D50). The box keeps its 16:9 size before the image loads (no layout
 * shift), the image fades in when it's ready, a missing large size falls back to the sizes that almost always exist, and a
 * removed video leaves the empty box.
 * Decorative: the song's title is always next to it, so `alt` is empty.
 */
export const Thumbnail = ({
  thumbnail,
  sizes,
  priority = false,
  className = "",
}: ThumbnailProps) => {
  const [state, setState] = useState<"loading" | "loaded" | "failed">("loading");
  const [srcSetFailed, setSrcSetFailed] = useState(false);
  const onMissing = () => (srcSetFailed ? setState("failed") : setSrcSetFailed(true));

  return (
    // self-start: a stretched flex item ignores aspect-ratio.
    <span className={`block aspect-video shrink-0 self-start overflow-hidden bg-line ${className}`}>
      {state !== "failed" && (
        <img
          src={thumbnail.src}
          srcSet={srcSetFailed ? thumbnail.fallbackSrcSet : thumbnail.srcSet}
          sizes={sizes}
          width={thumbnail.width}
          height={thumbnail.height}
          alt=""
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          // YouTube doesn't need to know which page of ours shows its image.
          referrerPolicy="no-referrer"
          onLoad={({ currentTarget: img }) =>
            // A missing file still loads: YouTube answers 404 with a 120×90 grey image. With srcset,
            // naturalWidth is in CSS pixels: about the box's width for a real file, a fifth or less for that one.
            img.naturalWidth < img.clientWidth / 2 ? onMissing() : setState("loaded")
          }
          onError={onMissing}
          data-loaded={state === "loaded" || undefined}
          className="size-full object-cover opacity-0 transition-opacity duration-300 data-loaded:opacity-100 motion-reduce:transition-none"
        />
      )}
    </span>
  );
};
