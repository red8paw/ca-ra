import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { blurAfterMouseClick, headerButton, iconButton } from "../components/controls";
import { createPitchShift, maxSemitones, type PitchShift } from "./pitch-shift";

/**
 * D57: − / + change the key one semitone (−6 … +6); the key between them resets it (D71). Each song starts in its own
 * key. The pitch shift loads on the first change, so a song that is never transposed doesn't download it.
 */
export const KeyControls = ({
  audioRef,
  delayRef,
}: {
  audioRef: RefObject<HTMLAudioElement | null>;
  /** Set to the pitch shift's delay, for the lyrics. */
  delayRef: RefObject<number>;
}) => {
  const { t } = useTranslation();
  const [semitones, setSemitones] = useState(0);
  const [failed, setFailed] = useState(false);
  // The promise, not the result: a second click while it loads reuses it, and an unmount closes it either way.
  const pitchRef = useRef<Promise<PitchShift> | null>(null);

  useEffect(
    () => () => {
      pitchRef.current?.then((pitch) => pitch.close()).catch(() => {});
    },
    [],
  );

  // Every key, also those chosen while it loads, reaches the pitch shift in order: last one wins.
  useEffect(() => {
    pitchRef.current?.then(
      (pitch) => {
        delayRef.current = pitch.delay;
        pitch.setSemitones(semitones);
      },
      () => setFailed(true),
    );
  }, [semitones, delayRef]);

  const change = (next: number) => {
    const audio = audioRef.current;
    const clamped = Math.max(-maxSemitones, Math.min(maxSemitones, next));
    if (!audio || clamped === semitones) return;
    // In the click: browsers start an AudioContext only from a user gesture.
    pitchRef.current ??= createPitchShift(audio);
    setSemitones(clamped);
  };

  if (failed) return <p className="text-sm text-ink-muted">{t("player.key.unavailable")}</p>;

  // A real minus sign (−1), like the − button, not a hyphen.
  const value = semitones > 0 ? `+${semitones}` : semitones < 0 ? `−${-semitones}` : "0";
  const icon = (path: string) => (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={path} />
    </svg>
  );
  // Three separate buttons, each a 40 px target (D71).
  const button = (label: string, next: number, content: ReactNode) => (
    <button
      type="button"
      aria-label={label}
      onClick={(event) => {
        blurAfterMouseClick(event);
        change(next);
      }}
      className={iconButton}
    >
      {content}
    </button>
  );

  return (
    <fieldset className="flex items-center gap-2 sm:gap-3">
      <legend className="sr-only">{t("player.key.title")}</legend>
      {button(t("player.key.down"), semitones - 1, icon("M5 12h14"))}
      {/* "Key 0", "Key +2": the key; a click resets it. Hover and focus show a reset icon instead of the number (a
          phone has no hover: a tap still resets, and − / + undo it). At 0 there is nothing to reset: it looks the
          same, but a click does nothing. */}
      <button
        type="button"
        aria-label={t("player.key.reset")}
        aria-disabled={semitones === 0}
        onClick={(event) => {
          blurAfterMouseClick(event);
          change(0);
        }}
        className={`${headerButton} group tabular-nums aria-disabled:pointer-events-none`}
      >
        <span aria-hidden>{t("player.key.title")}</span>
        {/* A fixed slot: the button keeps its width from 0 to +6. */}
        <span className="grid w-6 place-items-center text-base">
          <span
            aria-hidden
            className={semitones === 0 ? "" : "group-hover:hidden group-focus-visible:hidden"}
          >
            {value}
          </span>
          <span
            className={
              semitones === 0 ? "hidden" : "hidden group-hover:block group-focus-visible:block"
            }
          >
            {icon("M3 12a9 9 0 1 0 2.64-6.36L3 8M3 3v5h5")}
          </span>
        </span>
      </button>
      {/* Screen readers hear the new key here; the button above is named for what it does. */}
      <output className="sr-only">{value}</output>
      {button(t("player.key.up"), semitones + 1, icon("M12 5v14M5 12h14"))}
    </fieldset>
  );
};
