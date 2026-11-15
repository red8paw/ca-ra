import type { ReactNode } from "react";

/**
 * A captioned select with an icon on its left, for the Settings menu (language, theme). The caption, because
 * "System" alone wouldn't say what it is about. The transparent border shows in forced colours (Windows high
 * contrast), where the background goes.
 */
export const PillSelect = ({
  caption,
  icon,
  value,
  onChange,
  children,
}: {
  caption: string;
  /** The SVG's shapes, drawn on a 24 × 24 grid. */
  icon: ReactNode;
  value: string | undefined;
  onChange: (value: string) => void;
  /** The `<option>`s. */
  children: ReactNode;
}) => (
  <label className="grid gap-1 text-sm">
    <span className="px-1 text-xs text-ink-muted">{caption}</span>
    <span className="relative flex items-center">
      <svg
        viewBox="0 0 24 24"
        className="pointer-events-none absolute left-2.5 size-4 text-ink-muted"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        {icon}
      </svg>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 flex-1 cursor-pointer appearance-none rounded-full border border-transparent bg-ink/10 pr-3 pl-8 text-ink transition-colors hover:bg-ink/15"
      >
        {children}
      </select>
    </span>
  </label>
);
