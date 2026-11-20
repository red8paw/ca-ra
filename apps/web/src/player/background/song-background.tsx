import { Circle, Confetti, Squiggle, Stripes, Triangle } from "../../components/memphis-shapes";
import { scatterConfetti } from "./confetti";
import { useKaraokeSettings } from "../settings/karaoke-settings";
import type { ShapeColors } from "./song-colors";

// D72: free spots for the small shapes, away from the text, the controls and the big shapes: the middle of the
// header, above the cover, under the controls and, on wide screens, the side margins. None on a phone.
const confettiSpots = [
  "hidden md:block top-[3vh] left-[30vw]",
  "hidden md:block top-[2vh] left-[45vw]",
  "hidden md:block top-[2vh] left-[60vw]",
  "hidden md:block top-[12vh] left-[21vw]",
  "hidden md:block bottom-[3vh] left-[34vw]",
  "hidden md:block bottom-[2vh] left-[48vw]",
  "hidden md:block bottom-[2vh] left-[62vw]",
  // The side margins are wide enough from 1280 px.
  "hidden xl:block top-[58vh] left-[2vw]",
  "hidden xl:block top-[45vh] right-[2vw]",
  "hidden xl:block top-[68vh] right-[1.5vw]",
];

/**
 * D72: big Memphis shapes in the thumbnail's own colours behind the page, at the edges, away from the lyrics. They drift
 * (CSS only, no frame loop) unless the Background setting is Still or the system asks for reduced motion.
 * They stay clear of text (the lyrics canvas, the artist, the times): the circle sits under the song's buttons,
 * the triangle in the right margin (wide screens only), the stripes behind the cover. A phone's page is taller
 * than the screen, so there the shapes scroll with it and only the circle shows, behind the header's buttons.
 * 4–7 small shapes in the cover's colours sit in free spots, the same ones each time for a song.
 */
export const SongBackground = ({ songId, colors }: { songId: string; colors: ShapeColors }) => {
  const { motion } = useKaraokeSettings();
  const confetti = scatterConfetti(songId, Object.values(colors), confettiSpots.length);
  const drift = motion === "moving" ? "motion-safe:animate-drift" : "";
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden md:fixed"
    >
      <Circle
        color={colors.circle}
        className={`absolute -top-[16vw] -right-[16vw] size-[44vw] md:top-auto md:right-auto md:-bottom-[19vmax] md:-left-[9vmax] md:size-[30vmax] ${drift} [--drift-turn:0deg] [--drift-x:3vmax] [--drift-y:-2vmax] motion-safe:[animation-duration:9s]`}
      />
      <Triangle
        color={colors.triangle}
        className={`absolute top-[11vh] -right-[4vmax] hidden size-[9vmax] rotate-[14deg] xl:block ${drift} [--drift-turn:40deg] [--drift-x:-2vmax] [--drift-y:3vmax] motion-safe:[animation-duration:7s]`}
      />
      <Stripes
        color={colors.stripes}
        className={`absolute top-[16vh] left-[2vw] hidden h-[34vh] w-[9vw] -rotate-10 md:block ${drift} [--drift-turn:-2deg] [--drift-x:1vmax] [--drift-y:2vmax]`}
      />
      <Squiggle
        color={colors.zigzag}
        className={`absolute right-[3vw] bottom-[4vh] hidden w-[16vmax] md:block ${drift} [--drift-turn:-8deg] [--drift-x:-3vmax] [--drift-y:-1vmax] motion-safe:[animation-duration:6s]`}
      />
      {confetti.map((piece, i) => (
        <div
          key={piece.spot}
          // Every other piece drifts the other way.
          className={`absolute ${confettiSpots[piece.spot]} ${drift} ${i % 2 ? "[--drift-turn:20deg] [--drift-x:0.6vmax] [--drift-y:-0.6vmax]" : "[--drift-turn:-20deg] [--drift-x:-0.6vmax] [--drift-y:0.6vmax]"}`}
          style={{ width: piece.size, height: piece.size, animationDuration: `${piece.seconds}s` }}
        >
          <Confetti
            shape={piece.shape}
            color={piece.color}
            turn={piece.turn}
            className="size-full"
          />
        </div>
      ))}
    </div>
  );
};
