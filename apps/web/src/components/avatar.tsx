import { useState } from "react";

/**
 * The Google photo in a circle (D78). No photo, or it fails to load: the name's first letter; no name either: a
 * person icon. Decorative: the name or the button's label says who it is.
 */
export const Avatar = ({
  name,
  avatarUrl,
  className,
}: {
  name: string | null;
  avatarUrl: string | null;
  className: string;
}) => {
  const [failed, setFailed] = useState(false);
  if (avatarUrl && !failed) {
    return (
      <img
        src={avatarUrl}
        alt=""
        // Square, like Google's photos; the class sets the drawn size.
        width={96}
        height={96}
        // Google refuses some photo requests that carry a Referer.
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${className} shrink-0 rounded-full object-cover`}
      />
    );
  }
  if (name) {
    return (
      <span
        aria-hidden
        className={`${className} grid shrink-0 place-items-center rounded-full bg-yellow font-bold text-on-pop`}
      >
        {name.charAt(0).toUpperCase()}
      </span>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      className={`${className} shrink-0`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
    </svg>
  );
};
