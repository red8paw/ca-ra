/**
 * D66: Memphis decorations. Purely visual (aria-hidden, no pointer events). The caller places, sizes and
 * colours each one with `className` (a `bg-*` or `text-*` Memphis colour), so a page composes its own scene.
 */
const decoration = "pointer-events-none select-none";

export const Circle = ({ className }: { className: string }) => (
  <div aria-hidden className={`${decoration} rounded-full ${className}`} />
);

export const Triangle = ({ className }: { className: string }) => (
  <div
    aria-hidden
    className={`${decoration} [clip-path:polygon(50%_0,100%_100%,0_100%)] ${className}`}
  />
);

/** Diagonal ink stripes: they follow the theme (light stripes on the night paper). */
export const Stripes = ({ className }: { className: string }) => (
  <div
    aria-hidden
    className={`${decoration} bg-[repeating-linear-gradient(45deg,var(--color-ink)_0_5px,transparent_5px_12px)] ${className}`}
  />
);

/** A zigzag line in the current text colour. */
export const Squiggle = ({ className }: { className: string }) => (
  <svg
    aria-hidden
    viewBox="0 0 120 24"
    className={`${decoration} ${className}`}
    fill="none"
    stroke="currentColor"
    strokeWidth="6"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M4 18 18 6l14 12 14-12 14 12 14-12 14 12 14-12 12 10" />
  </svg>
);
