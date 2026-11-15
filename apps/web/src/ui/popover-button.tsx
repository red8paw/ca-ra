import { useId, type ReactNode } from "react";
import { blurAfterMouseClick, iconButton } from "./controls";

/**
 * A round icon button that opens a native popover: Escape and a click outside close it. After a mouse click the
 * focus leaves the button, so Space plays on the player (D52). Popovers are in every browser D54 serves.
 */
export const PopoverButton = ({
  label,
  icon,
  className = "",
  panelClassName,
  children,
}: {
  label: string;
  /** The SVG's shapes, drawn on a 24 × 24 grid with a 1.8 stroke. */
  icon: ReactNode;
  className?: string;
  /** Where the panel sits and how its content is laid out. */
  panelClassName: string;
  children: ReactNode;
}) => {
  const id = useId();
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-label={label}
        onClick={blurAfterMouseClick}
        className={`${iconButton} ${className}`}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          {icon}
        </svg>
      </button>
      <div
        id={id}
        popover="auto"
        className={`rounded-2xl border border-line bg-surface p-5 text-ink shadow-2xl ${panelClassName}`}
      >
        {children}
      </div>
    </>
  );
};
