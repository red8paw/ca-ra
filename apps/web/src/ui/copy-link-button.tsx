import { useTranslation } from "react-i18next";
import {
  blurAfterMouseClick,
  headerButton,
  iconButton,
  statusColors,
} from "../components/controls";
import { useCopyLink } from "./use-copy-link";

/**
 * Copies this page's link. The result shows on the button for 2 s: a tick on green, or a cross on red.
 * With a `label` (a room's Share), the text says it too; without one, it is a square icon button (a song's link).
 */
export const CopyLinkButton = ({ label }: { label?: string }) => {
  const { t } = useTranslation();
  const { status, copy } = useCopyLink();

  return (
    <>
      <button
        type="button"
        aria-label={label ? undefined : t("player.copyLink")}
        data-status={status === "copied" ? "ok" : status === "copyFailed" ? "failed" : undefined}
        onClick={(event) => {
          blurAfterMouseClick(event);
          void copy();
        }}
        className={`${label ? headerButton : iconButton} ${statusColors}`}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          aria-hidden
        >
          {/* A check or a cross too, not colour alone (WCAG 1.4.1). */}
          {status === "copied" && <path d="M5 12.5l4.5 4.5L19 7" />}
          {status === "copyFailed" && <path d="M6 6l12 12M18 6L6 18" />}
          {status === null && (
            <>
              <path d="M10 14a4.5 4.5 0 006.4 0l3-3a4.5 4.5 0 00-6.4-6.4l-1 1" />
              <path d="M14 10a4.5 4.5 0 00-6.4 0l-3 3a4.5 4.5 0 006.4 6.4l1-1" />
            </>
          )}
        </svg>
        {label &&
          (status === "copied"
            ? t("share.copied")
            : status === "copyFailed"
              ? t("share.failed")
              : label)}
      </button>
      {/* For screen readers; the button shows it on screen. */}
      <output className="sr-only">
        {status === "copied" && t("player.linkCopied")}
        {status === "copyFailed" && t("player.copyFailed")}
      </output>
    </>
  );
};
