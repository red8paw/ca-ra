import { useRef, useState } from "react";

/** Copies this page's link; `status` says how it went for 2 s (the player's and a room's copy button). */
export const useCopyLink = () => {
  const [status, setStatus] = useState<"copied" | "copyFailed" | null>(null);
  // A new copy cancels the last one's timer, so it can't clear this copy's status early.
  const hideStatus = useRef<ReturnType<typeof setTimeout>>(undefined);

  const copy = async () => {
    // `navigator.clipboard` is missing on a non-secure page (http on a phone), and writing can be refused.
    const copied = await navigator.clipboard?.writeText(window.location.href).then(
      () => true,
      () => false,
    );
    setStatus(copied ? "copied" : "copyFailed");
    clearTimeout(hideStatus.current);
    hideStatus.current = setTimeout(() => setStatus(null), 2000);
  };

  return { status, copy };
};
