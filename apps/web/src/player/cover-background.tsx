import { useEffect, useRef, useState } from "react";
import { coverSprites, turn, type Angles } from "./cover-sprites";
import { useKaraokeSettings } from "./karaoke-settings";

// D52: drawn on a tiny canvas that CSS stretches to the window, so the big blur costs almost nothing.
const canvasWidth = 64;
const frameMs = 1000 / 15;
// Apple uses contrast 1.9 and a 50% black layer: on darker YouTube thumbnails that turns almost black,
// so these values are tuned against the reference video instead.
const filter = `blur(${canvasWidth * 0.06}px) saturate(2.75) contrast(1.4) brightness(0.85)`;

/** The song's cover as slowly moving, blurred colour shapes behind the whole page (D52). */
export const CoverBackground = ({ src }: { src: string }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState(false);
  // D55: read by the loop through a ref, so a change doesn't reload the image.
  const { motion } = useKaraokeSettings();
  const motionRef = useRef(motion);
  useEffect(() => {
    motionRef.current = motion;
  }, [motion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const image = new Image();
    image.referrerPolicy = "no-referrer";
    image.src = src;

    // Still: one frame, drawn again only after a resize (which clears the canvas).
    let stale = true;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry?.contentRect ?? { width: 0, height: 0 };
      if (width > 0) canvas.height = Math.round((canvasWidth * height) / width);
      stale = true;
    });
    observer.observe(canvas);

    let angles: Angles = [0, 0, 0, 0];
    const draw = () => {
      const { width, height } = canvas;
      // The middle square of the 16:9 thumbnail.
      const side = Math.min(image.naturalWidth, image.naturalHeight);
      const sx = (image.naturalWidth - side) / 2;
      const sy = (image.naturalHeight - side) / 2;
      ctx.filter = filter;
      for (const s of coverSprites(angles, width, height)) {
        ctx.setTransform(1, 0, 0, 1, s.x, s.y);
        ctx.rotate(s.rotation);
        ctx.drawImage(image, sx, sy, side, side, -s.size / 2, -s.size / 2, s.size, s.size);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.filter = "none";
      ctx.fillStyle = "rgb(0 0 0 / 0.25)";
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = "rgb(255 255 255 / 0.05)";
      ctx.fillRect(0, 0, width, height);
    };

    let frame = 0;
    let last: number | undefined;
    const loop = (ms: number) => {
      // The system's reduced motion makes "moving" calm (D55).
      const motion =
        motionRef.current === "moving" && reducedMotion.matches ? "calm" : motionRef.current;
      const seconds = (ms - (last ?? ms)) / 1000;
      if (motion === "still") {
        if (stale) draw();
        stale = false;
        last = ms;
      } else if (last === undefined || seconds * 1000 >= frameMs) {
        angles = turn(angles, seconds, motion);
        last = ms;
        draw();
        stale = true;
      }
      frame = requestAnimationFrame(loop);
    };
    // A failed image (removed video) leaves the plain page background.
    image.onload = () => {
      setLoaded(true);
      frame = requestAnimationFrame(loop);
    };

    return () => {
      image.onload = null;
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [src]);

  return (
    <canvas
      ref={canvasRef}
      width={canvasWidth}
      aria-hidden
      data-loaded={loaded || undefined}
      // Larger than the window: the blur fades the canvas edges, and they stay off screen.
      className="pointer-events-none fixed top-[-10%] left-[-10%] -z-10 h-[120%] w-[120%] opacity-0 transition-opacity duration-1000 data-loaded:opacity-100 motion-reduce:transition-none"
    />
  );
};
