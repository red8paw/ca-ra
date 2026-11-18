import type { ReactNode } from "react";

/**
 * An error the user can act on (D66): what went wrong (`title`), what to do next (`children`), and an optional
 * button for it (`action`). `role="alert"`: screen readers read it out when it appears.
 */
export const Alert = ({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) => (
  <div
    role="alert"
    className="flex w-full max-w-md items-start gap-3 border-2 border-danger bg-surface p-4 text-left text-danger shadow-[4px_4px_0_var(--color-danger)] motion-safe:animate-pop-in"
  >
    <svg
      viewBox="0 0 24 24"
      className="mt-0.5 size-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 3 2 20h20L12 3zM12 10v4M12 17.5v.5" />
    </svg>
    <div className="grid flex-1 gap-1">
      <p className="font-bold">{title}</p>
      <p className="text-ink-muted">{children}</p>
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  </div>
);
