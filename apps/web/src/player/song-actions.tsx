import { useState } from "react";
import { useTranslation } from "react-i18next";

const buttonClass =
  "grid size-10 place-items-center rounded-full text-ink/80 transition-colors hover:bg-ink/10 hover:text-ink aria-pressed:text-accent";

/** Favourite and copy link, next to the song's title. */
export const SongActions = () => {
  const { t } = useTranslation();
  // shortcut: the star is UI only, not saved (Sam: UI first); store it with the favourites slice.
  const [favorite, setFavorite] = useState(false);
  const [copyStatus, setCopyStatus] = useState<"copied" | "copyFailed" | null>(null);

  const copyLink = async () => {
    // `navigator.clipboard` is missing on a non-secure page (http on a phone), and writing can be refused.
    const copied = await navigator.clipboard?.writeText(window.location.href).then(
      () => true,
      () => false,
    );
    setCopyStatus(copied ? "copied" : "copyFailed");
    setTimeout(() => setCopyStatus(null), 2000);
  };

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-label={t("player.favorite")}
        aria-pressed={favorite}
        onClick={() => setFavorite(!favorite)}
        className={buttonClass}
      >
        <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
          <path
            d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"
            fill={favorite ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <button
        type="button"
        aria-label={t("player.copyLink")}
        onClick={() => void copyLink()}
        className={buttonClass}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          aria-hidden
        >
          <path d="M10 14a4.5 4.5 0 006.4 0l3-3a4.5 4.5 0 00-6.4-6.4l-1 1" />
          <path d="M14 10a4.5 4.5 0 00-6.4 0l-3 3a4.5 4.5 0 006.4 6.4l1-1" />
        </svg>
      </button>
      <output className="text-sm text-ink/80">
        {copyStatus === "copied" && t("player.linkCopied")}
        {copyStatus === "copyFailed" && t("player.copyFailed")}
      </output>
    </div>
  );
};
