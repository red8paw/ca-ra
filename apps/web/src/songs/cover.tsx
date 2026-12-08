import { useState } from "react";

type CoverProps = {
  /** The song's `coverUrl`: a 600 px square (D50). */
  src: string;
  /** The page's main image (its Largest Contentful Paint): load it first, not lazily. */
  priority?: boolean;
  className?: string;
};

/**
 * A song's album cover (D50). The square box keeps its size before the image loads (no layout shift), the image
 * fades in when it's ready, and a file that can't be loaded leaves the empty box.
 * Decorative: the song's title is always next to it, so `alt` is empty.
 */
export const Cover = ({ src, priority = false, className = "" }: CoverProps) => {
  const [state, setState] = useState<"loading" | "loaded" | "failed">("loading");

  return (
    // self-start: a stretched flex item ignores aspect-ratio.
    <span
      className={`block aspect-square shrink-0 self-start overflow-hidden bg-line ${className}`}
    >
      {state !== "failed" && (
        <img
          src={src}
          width={600}
          height={600}
          alt=""
          // CORS, like the player's colour sampler (D72): one cached copy that both can use. Without it the
          // browser caches the NAS's answer without the CORS header, and the sampler can't read the pixels.
          crossOrigin="anonymous"
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          onLoad={() => setState("loaded")}
          onError={() => setState("failed")}
          data-loaded={state === "loaded" || undefined}
          className="size-full object-cover opacity-0 transition-opacity duration-300 data-loaded:opacity-100 motion-reduce:transition-none"
        />
      )}
    </span>
  );
};
