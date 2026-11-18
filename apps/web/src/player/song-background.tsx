import { Circle, Squiggle, Stripes, Triangle } from "../components/memphis-shapes";
import { useKaraokeSettings } from "./karaoke-settings";
import type { ShapeColors, SongColor } from "./song-colors";

const fill: Record<SongColor, string> = {
  pink: "bg-pink",
  coral: "bg-coral",
  yellow: "bg-yellow",
  aqua: "bg-aqua",
  periwinkle: "bg-periwinkle",
};
// The zigzag is a stroke in the text colour.
const stroke: Record<SongColor, string> = {
  pink: "text-pink",
  coral: "text-coral",
  yellow: "text-yellow",
  aqua: "text-aqua",
  periwinkle: "text-periwinkle",
};

/**
 * D72: big Memphis shapes in the thumbnail's colours behind the page, at the edges, away from the lyrics. They drift
 * (CSS only, no frame loop) unless the Background setting is Still or the system asks for reduced motion.
 * They stay clear of text (the lyrics canvas, the artist, the times): the circle sits under the song's buttons,
 * the triangle in the right margin (wide screens only), the stripes behind the cover. A phone's page is taller
 * than the screen, so there the shapes scroll with it and only the circle shows, behind the header's buttons.
 */
export const SongBackground = ({ colors }: { colors: ShapeColors }) => {
  const { motion } = useKaraokeSettings();
  const drift = motion === "moving" ? "motion-safe:animate-drift" : "";
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden md:fixed"
    >
      <Circle
        className={`absolute -top-[16vw] -right-[16vw] size-[44vw] md:top-auto md:right-auto md:-bottom-[19vmax] md:-left-[9vmax] md:size-[30vmax] ${fill[colors.circle]} ${drift} [--drift-turn:0deg] [--drift-x:3vmax] [--drift-y:-2vmax] motion-safe:[animation-duration:9s]`}
      />
      <Triangle
        className={`absolute top-[11vh] -right-[4vmax] hidden size-[9vmax] rotate-[14deg] xl:block ${fill[colors.triangle]} ${drift} [--drift-turn:40deg] [--drift-x:-2vmax] [--drift-y:3vmax] motion-safe:[animation-duration:7s]`}
      />
      <Stripes
        className={`absolute top-[16vh] left-[2vw] hidden h-[34vh] w-[9vw] -rotate-10 md:block ${drift} [--drift-turn:-2deg] [--drift-x:1vmax] [--drift-y:2vmax]`}
      />
      <Squiggle
        className={`absolute right-[3vw] bottom-[4vh] hidden w-[16vmax] md:block ${stroke[colors.zigzag]} ${drift} [--drift-turn:-8deg] [--drift-x:-3vmax] [--drift-y:-1vmax] motion-safe:[animation-duration:6s]`}
      />
    </div>
  );
};
