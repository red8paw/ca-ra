import type { ReactNode } from "react";

const markers = { pink: "bg-pink", yellow: "bg-yellow", teal: "bg-teal" } as const;

/** D66: a section title (h2) with a Memphis diamond in front; each section can pick its colour. */
export const SectionHeading = ({
  id,
  marker,
  children,
}: {
  id?: string;
  marker: keyof typeof markers;
  children: ReactNode;
}) => (
  <h2 id={id} className="flex items-center gap-2.5 text-xl font-black tracking-tight uppercase">
    <span
      aria-hidden
      className={`size-3 shrink-0 rotate-45 border-2 border-ink ${markers[marker]}`}
    />
    {children}
  </h2>
);
