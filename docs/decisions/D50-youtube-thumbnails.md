# D50: Song thumbnails from YouTube, as a responsive, lazy image

- **Status:** accepted (Sam: "YouTube image URL"; the details are Claude's recommendation) · 2026-11-14
- **Tags:** frontend, performance, security, images
- **Code:** `packages/supabase-api/src/mappers.ts` (`toThumbnail`), `apps/web/src/songs/thumbnail.tsx`,
  `apps/web/public/_headers`, `apps/web/index.html`, `apps/web/e2e/thumbnails.spec.ts`
- **Related:** D24, D28, D31, D45, product.md (performance budget)

## Decision

1. **Source:** `https://i.ytimg.com/vi/<video id>/…`, built from `youtube_video_id` in the mapper. Nothing is
   stored; the app gets a `Thumbnail` (`src`, `srcSet`, `width`, `height`) and never builds a YouTube URL.
2. **Files:** `mqdefault.jpg` (320×180) and `hqdefault.jpg` (480×360) in `srcset`, with `sizes` per place
   (64–128 px). Both exist for every video. `hqdefault` has black bars: `object-fit: cover` in a 16:9 box crops them.
3. **Loading:** `loading="lazy"` and `fetchpriority="auto"`, except the page's first images (the first 3 rows
   of the song list, the player's header): `eager` and `high`. `decoding="async"`.
   `<link rel="preconnect" href="https://i.ytimg.com">` in `index.html`.
4. **No layout shift:** the box is `aspect-video` with `width` / `height` on the image, so it has its size before
   the file arrives (CLS budget < 0.1, tested in E2E with late images).
5. **Fade in** when loaded (`data-loaded`), not with `prefers-reduced-motion`. **A failed image** (removed
   video) leaves the tinted box.
6. **Privacy and CSP:** `referrerpolicy="no-referrer"`, so YouTube doesn't learn which page shows the image;
   `img-src 'self' https://i.ytimg.com`. `alt=""`: the title is always next to the image.

## Why

Sam: the thumbnail is the only image on the site, and it's a showcase. YouTube's CDN serves every size, with
cache headers, at no cost. In our private bucket each image would need a signed URL (one request per image, and a
URL that changes, so no browser cache).

## Rejected

- **Storage bucket** (the worker uploads yt-dlp's thumbnail): a column, a migration, signed URLs, no gain.
- **WebP** (`vi_webp/…`): measured on our six seed videos, 10% smaller for `mqdefault`, 13% for `hqdefault`,
  and bigger for one video. A `<picture>` with a second set of URLs that can be missing isn't worth 1–2 KB.
- **`maxresdefault` / `sddefault`:** missing for some videos (YouTube then returns a grey placeholder).
- **A blurred placeholder (LQIP):** one more request per image for a 64–128 px image.

## Consequences

- One third party on every page with songs. A video removed from YouTube loses its thumbnail.
- E2E serves a local image for `i.ytimg.com` in `thumbnails.spec.ts`; the CSP tests load the real ones (a
  network failure there only leaves empty boxes).
