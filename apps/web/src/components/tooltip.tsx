import { useState, type ReactNode } from "react";

const aligns = { center: "left-1/2 -translate-x-1/2", end: "right-0" } as const;

/**
 * A short label under a control, on hover (after a moment) and on keyboard focus. Visual only: the control carries
 * the same text as its accessible name. WCAG 1.4.13: it stays while the pointer moves onto it (the padding bridges
 * the gap), and Escape hides it. `end` keeps it on screen for a control at the right edge.
 */
export const Tooltip = ({
  label,
  align = "center",
  children,
}: {
  label: string;
  align?: keyof typeof aligns;
  children: ReactNode;
}) => {
  const [dismissed, setDismissed] = useState(false);
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- Escape from the control inside (WCAG 1.4.13)
    <span
      className="group/tip relative inline-flex"
      onKeyDown={(event) => {
        if (event.key === "Escape") setDismissed(true);
      }}
      onPointerLeave={() => setDismissed(false)}
      onBlur={() => setDismissed(false)}
    >
      {children}
      {dismissed ? null : (
        <span
          aria-hidden
          className={`pointer-events-none absolute top-full z-30 pt-2 opacity-0 transition-opacity group-hover/tip:pointer-events-auto group-hover/tip:opacity-100 group-hover/tip:delay-300 group-has-focus-visible/tip:opacity-100 ${aligns[align]}`}
        >
          <span className="block border-2 border-ink bg-ink px-2 py-1 text-xs font-bold whitespace-nowrap text-bg">
            {label}
          </span>
        </span>
      )}
    </span>
  );
};
