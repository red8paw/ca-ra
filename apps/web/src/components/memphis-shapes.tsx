import { confettiPaths, type ConfettiShape } from "./confetti-shapes";

/**
 * D66: Memphis decorations. Purely visual (aria-hidden, no pointer events). The caller places, sizes and
 * colours each one with `className` (a `bg-*` or `text-*` Memphis colour), so a page composes its own scene.
 * `color` is any CSS colour instead, e.g. one read from a picture (D72).
 */
const decoration = "pointer-events-none select-none";

type ShapeProps = { className: string; color?: string };

export const Circle = ({ className, color }: ShapeProps) => (
  <div
    aria-hidden
    className={`${decoration} rounded-full ${className}`}
    style={{ backgroundColor: color }}
  />
);

export const Triangle = ({ className, color }: ShapeProps) => (
  <div
    aria-hidden
    className={`${decoration} [clip-path:polygon(50%_0,100%_100%,0_100%)] ${className}`}
    style={{ backgroundColor: color }}
  />
);

/** Diagonal stripes, in ink unless `color` is given: they follow the theme (light stripes on the night paper). */
export const Stripes = ({ className, color }: ShapeProps) => (
  <div
    aria-hidden
    className={`${decoration} bg-[repeating-linear-gradient(45deg,currentColor_0_5px,transparent_5px_12px)] text-ink ${className}`}
    style={{ color }}
  />
);

/** A zigzag line in the current text colour. */
export const Squiggle = ({ className, color }: ShapeProps) => (
  <svg
    aria-hidden
    viewBox="0 0 120 24"
    className={`${decoration} ${className}`}
    style={{ color }}
    fill="none"
    stroke="currentColor"
    strokeWidth="6"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M4 18 18 6l14 12 14-12 14 12 14-12 14 12 14-12 12 10" />
  </svg>
);

/** One small shape, filled with `color`, turned by `turn` degrees. */
export const Confetti = ({
  shape,
  className,
  color,
  turn = 0,
}: ShapeProps & { shape: ConfettiShape; turn?: number }) => (
  <svg
    aria-hidden
    viewBox="0 0 24 24"
    className={`${decoration} ${className}`}
    style={{ color, rotate: `${turn}deg` }}
    fill="currentColor"
    fillRule="evenodd"
  >
    <path d={confettiPaths[shape]} />
  </svg>
);
